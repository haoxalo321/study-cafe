import { ServiceBusyError } from '../../common/errors/service-busy.error.js';

/** Có người đang chờ trả lời → đi trước; `bulk`: nhập hàng loạt, chờ bao lâu cũng được. */
export const HashPriority = { INTERACTIVE: 'interactive', BULK: 'bulk' } as const;
export type HashPriority = (typeof HashPriority)[keyof typeof HashPriority];

export class PasswordHashBusyError extends ServiceBusyError {}

interface Waiter {
  start: () => void;
  giveUp?: NodeJS.Timeout;
}

/**
 * Chỉ cho `limit` lượt băm mật khẩu chạy cùng lúc, còn lại xếp hàng. Băm tốn gần trọn 1 nhân CPU và 19 MiB
 * mỗi lượt: chạy hết cùng lúc thì mọi request khác, kể cả `/health`, phải chờ.
 */
export class PasswordHashQueue {
  private running = 0;
  private readonly waiters: Record<HashPriority, Waiter[]> = {
    [HashPriority.INTERACTIVE]: [],
    [HashPriority.BULK]: [],
  };

  constructor(
    private readonly limit: number,
    private readonly maxWaitMs: number,
    private readonly onStart: (priority: HashPriority, waitedMs: number) => void = () => undefined,
  ) {}

  get waiting(): Record<HashPriority, number> {
    const { interactive, bulk } = this.waiters;
    return { interactive: interactive.length, bulk: bulk.length };
  }

  async run<T>(priority: HashPriority, work: () => Promise<T>): Promise<T> {
    const queuedAt = performance.now();
    await this.enter(priority);
    try {
      this.onStart(priority, performance.now() - queuedAt);
      return await work();
    } finally {
      this.leave();
    }
  }

  private enter(priority: HashPriority): Promise<void> {
    if (this.running < this.limit) {
      this.running += 1;
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const line = this.waiters[priority];
      const waiter: Waiter = { start: resolve };
      if (priority === HashPriority.INTERACTIVE)
        waiter.giveUp = setTimeout(() => {
          line.splice(line.indexOf(waiter), 1);
          reject(new PasswordHashBusyError(`Chờ băm mật khẩu quá ${this.maxWaitMs} ms`));
        }, this.maxWaitMs);
      line.push(waiter);
    });
  }

  /** Chuyển thẳng lượt cho người kế tiếp nên `running` giữ nguyên, không ai chen vào giữa được. */
  private leave(): void {
    const next = this.waiters.interactive.shift() ?? this.waiters.bulk.shift();
    if (!next) {
      this.running -= 1;
      return;
    }
    clearTimeout(next.giveUp);
    next.start();
  }
}
