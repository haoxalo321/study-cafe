import { Controller, Get, Inject } from '@nestjs/common';
import { API_ROUTES } from '@cafe/shared';
import { ENV, type Env } from '../../config/env.js';
import { Public } from '../auth/decorators.js';
import { DatabaseBusyError } from '../database/database-busy.js';
import { PrismaService } from '../database/prisma.service.js';

/** DB không trả lời trong khoảng này → coi như chưa sẵn sàng. Đủ dài để Neon thức dậy. */
const READY_TIMEOUT_MS = 10_000;

@Controller()
export class HealthController {
  private probe: Promise<unknown> | null = null;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /**
   * Còn sống: tiến trình trả lời được. Không chạm DB, vì DB hỏng thì khởi động lại API không giúp gì.
   * `commit`: smoke test sau khi deploy so với commit vừa đưa lên.
   */
  @Public()
  @Get(API_ROUTES.HEALTH)
  live(): { status: 'ok'; commit: string | null } {
    return { status: 'ok', commit: this.env.VERCEL_GIT_COMMIT_SHA ?? null };
  }

  /** Sẵn sàng: phục vụ được request cần DB. Hỏng → 503. */
  @Public()
  @Get(API_ROUTES.HEALTH_READY)
  async ready(): Promise<{ status: 'ok'; db: 'up' }> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`quá ${READY_TIMEOUT_MS}ms`)), READY_TIMEOUT_MS);
    });
    // DB treo mà vẫn bị hỏi liên tục → dùng chung 1 câu đang chờ, không chiếm thêm kết nối.
    this.probe ??= this.prisma.$queryRaw`SELECT 1`.finally(() => (this.probe = null));
    try {
      await Promise.race([this.probe, timeout]);
    } catch (error) {
      throw new DatabaseBusyError(error);
    } finally {
      clearTimeout(timer);
    }
    return { status: 'ok', db: 'up' };
  }
}
