import { type BeforeApplicationShutdown, Injectable, Logger } from '@nestjs/common';
import { waitUntil } from '@vercel/functions';
import type { AfterResponsePort } from '../../common/ports/after-response.port.js';

/** Vercel tạm dừng Function ngay sau khi trả lời, trừ khi có `waitUntil`. Ở máy dev, `waitUntil` không làm gì. */
@Injectable()
export class AfterResponseAdapter implements AfterResponsePort, BeforeApplicationShutdown {
  private readonly logger = new Logger(AfterResponseAdapter.name);
  private readonly running = new Set<Promise<void>>();

  run(name: string, work: () => Promise<unknown>): void {
    const job: Promise<void> = work()
      .then(() => undefined)
      .catch((error: unknown) =>
        this.logger.error(`${name}: ${error instanceof Error ? error.message : String(error)}`),
      )
      .finally(() => this.running.delete(job));
    this.running.add(job);
    waitUntil(job);
  }

  /** Mọi việc đang chạy đã xong. */
  async idle(): Promise<void> {
    await Promise.all(this.running);
  }

  /** Chờ xong việc trước khi database đóng. */
  beforeApplicationShutdown(): Promise<void> {
    return this.idle();
  }
}
