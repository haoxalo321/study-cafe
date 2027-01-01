import { randomUUID } from 'node:crypto';
import { Body, Controller, type INestApplication, Post } from '@nestjs/common';
import { ErrorCode, IDEMPOTENCY_KEY_HEADER, Role } from '@cafe/shared';
import request from 'supertest';
import { CurrentActor, SignedIn } from '../src/core/auth/decorators.js';
import type { Actor } from '../src/common/access/actor.js';
import { Idempotent } from '../src/core/http/idempotency.interceptor.js';
import type { PrismaService } from '../src/core/database/prisma.service.js';
import { httpOf, loginAs } from './support/http.js';
import { createAccount, createTestApp, resetDatabase } from './support/test-app.js';

const EMAIL = 'staff@test.local';
const PATH = '/api/v1/test-items';

let created = 0;
@Controller('test-items')
class TestItemsController {
  @SignedIn()
  @Idempotent()
  @Post()
  async create(@Body() body: { name: string }, @CurrentActor() actor: Actor) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    if (body.name === 'hỏng') throw new Error('hỏng giữa chừng');
    return { number: ++created, by: actor.id };
  }
}

describe('Chống tạo trùng (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let cookie: string;

  const send = (key: string, name = 'Cà phê') =>
    request(httpOf(app)).post(PATH).set('Cookie', cookie).set(IDEMPOTENCY_KEY_HEADER, key).send({ name });

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp({ controllers: [TestItemsController] }));
  });
  beforeEach(async () => {
    created = 0;
    await resetDatabase(prisma);
    await createAccount(prisma, { email: EMAIL, role: Role.STAFF });
    cookie = await loginAs(app, EMAIL);
  });
  afterAll(() => app.close());

  it('gửi lại cùng khóa, kể cả cùng lúc → chỉ tạo một lần, cùng câu trả lời', async () => {
    const key = randomUUID();
    const [first, second] = await Promise.all([send(key), send(key)]);
    const third = await send(key).expect(201);
    expect(first.body).toEqual(second.body);
    expect(third.body).toEqual(first.body);
    expect(created).toBe(1);
  });

  it('cùng khóa nhưng nội dung khác → 409; khóa sai dạng → 400', async () => {
    const key = randomUUID();
    await send(key).expect(201);
    const res = await send(key, 'Trà').expect(409);
    expect(res.body).toMatchObject({ error: { code: ErrorCode.IDEMPOTENCY_KEY_REUSED } });
    await send('abc').expect(400);
  });

  it('lần đầu thất bại → khóa dùng lại được', async () => {
    const key = randomUUID();
    await send(key, 'hỏng').expect(500);
    await send(key).expect(201);
  });
});
