import type { INestApplication, Type } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { AccountStatus, type Locale, type Role } from '@cafe/shared';
import { AppModule } from '../../src/app.module.js';
import { configureApp } from '../../src/app.setup.js';
import { CLOCK, type ClockPort } from '../../src/common/ports/clock.port.js';
import { AFTER_RESPONSE } from '../../src/common/ports/after-response.port.js';
import {
  EMAIL_SENDER,
  type EmailSenderPort,
  type OutgoingEmail,
} from '../../src/common/ports/email-sender.port.js';
import { PASSWORD_HASHER } from '../../src/common/ports/password-hasher.port.js';
import { ENV, type Env } from '../../src/config/env.js';
import { PrismaService } from '../../src/core/database/prisma.service.js';
import type { AfterResponseAdapter } from '../../src/core/http/after-response.adapter.js';
import { Argon2PasswordHasher } from '../../src/core/security/argon2-password-hasher.js';
import { hashPassword, PASSWORD_HASH_OPTIONS } from '../../src/core/security/password-hash.js';
import { testDatabaseUrl } from './test-database.js';

export const TEST_PASSWORD = 'Test@12345';
export const TEST_WEB_ORIGIN = 'http://localhost:3100';
export const TEST_CRON_SECRET = 'khoa-chi-dung-trong-test';

/** Tham số nhẹ cho nhanh. API trong test cũng dùng tham số này, nếu không lần đăng nhập nào cũng phải băm lại. */
const TEST_HASH_OPTIONS = { ...PASSWORD_HASH_OPTIONS, memoryCost: 1024 };
let testPasswordHash: Promise<string> | undefined;
const hashTestPassword = () => (testPasswordHash ??= hashPassword(TEST_PASSWORD, TEST_HASH_OPTIONS));

/** Đồng hồ chỉnh được: kiểm hạn phiên, giới hạn đăng nhập mà không phải chờ. */
export class TestClock implements ClockPort {
  private offsetMs = 0;
  now(): Date {
    return new Date(Date.now() + this.offsetMs);
  }
  advance(ms: number): void {
    this.offsetMs += ms;
  }
  reset(): void {
    this.offsetMs = 0;
  }
}

/** Hộp thư giả: giữ mọi thư đã gửi, không gửi ra ngoài. */
export class TestMailbox implements EmailSenderPort {
  sent: OutgoingEmail[] = [];
  /** Máy chủ email đang lỗi. */
  broken = false;

  send(email: OutgoingEmail): Promise<void> {
    if (this.broken) return Promise.reject(new Error('máy chủ email không trả lời'));
    this.sent.push(email);
    return Promise.resolve();
  }
  reset(): void {
    this.sent = [];
    this.broken = false;
  }
  to(email: string): OutgoingEmail[] {
    return this.sent.filter((mail) => mail.to.email === email);
  }
  /** Mã trong liên kết của thư mới nhất gửi tới địa chỉ này. */
  tokenFor(email: string): string {
    return /\/set-password#([\w-]+)/.exec(this.to(email).at(-1)?.text ?? '')?.[1] ?? '';
  }
}

/** App như bản chạy thật, nối database riêng của worker này. `controllers`: endpoint chỉ có trong test. */
export async function createTestApp({ controllers = [] }: { controllers?: Type[] } = {}): Promise<{
  app: INestApplication;
  prisma: PrismaService;
  clock: TestClock;
  mailbox: TestMailbox;
  /** Chờ xong các việc chạy sau khi trả lời. */
  settled: () => Promise<void>;
}> {
  process.env['DATABASE_URL'] = testDatabaseUrl();
  process.env['NODE_ENV'] = 'test';
  process.env['WEB_ORIGIN'] = TEST_WEB_ORIGIN;
  process.env['CRON_SECRET'] = TEST_CRON_SECRET;
  const clock = new TestClock();
  const mailbox = new TestMailbox();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule], controllers })
    .overrideProvider(CLOCK)
    .useValue(clock)
    .overrideProvider(EMAIL_SENDER)
    .useValue(mailbox)
    .overrideProvider(PASSWORD_HASHER)
    .useFactory({ factory: (env: Env) => new Argon2PasswordHasher(env, TEST_HASH_OPTIONS), inject: [ENV] })
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ logger: false });
  configureApp(app, app.get<Env>(ENV));
  await app.init();
  const after = app.get<AfterResponseAdapter>(AFTER_RESPONSE);
  return { app, prisma: app.get(PrismaService), clock, mailbox, settled: () => after.idle() };
}

/** Xóa sạch dữ liệu trước mỗi test: mọi bảng trừ bảng migration, thêm bảng mới không phải sửa ở đây. */
export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(`DO $$
    DECLARE name text;
    BEGIN
      SET LOCAL session_replication_role = replica;
      FOR name IN SELECT tablename FROM pg_tables
        WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
      LOOP
        EXECUTE format('DELETE FROM %I', name);
      END LOOP;
    END $$`);
}

export async function createAccount(
  prisma: PrismaService,
  data: { email: string; role: Role; fullName?: string; status?: AccountStatus; locale?: Locale },
) {
  const status = data.status ?? AccountStatus.ACTIVE;
  return prisma.staffUser.create({
    data: {
      fullName: data.email,
      ...data,
      status,
      passwordHash: status === AccountStatus.INVITED ? null : await hashTestPassword(),
    },
  });
}
