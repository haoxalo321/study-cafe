import { HashPriority, PasswordHashBusyError, PasswordHashQueue } from '../password-hash-queue.js';

const { INTERACTIVE, BULK } = HashPriority;

/** Việc chỉ xong khi test gọi `done`. */
function job(name: string, log: string[]) {
  let done!: () => void;
  const finished = new Promise<void>((resolve) => (done = resolve));
  return {
    done,
    work: async () => {
      log.push(name);
      await finished;
      return name;
    },
  };
}
const settle = () => new Promise((resolve) => setImmediate(resolve));

describe('PasswordHashQueue', () => {
  afterEach(() => vi.useRealTimers());

  it('chỉ chạy đúng số lượt cho phép, người đăng nhập đi trước việc hàng loạt', async () => {
    const log: string[] = [];
    const queue = new PasswordHashQueue(2, 5_000);
    const jobs = ['bulk-1', 'bulk-2', 'bulk-3', 'login-1', 'login-2'].map((name) => ({
      ...job(name, log),
      priority: name.startsWith('bulk') ? BULK : INTERACTIVE,
    }));
    const results = jobs.map((j) => queue.run(j.priority, j.work));

    await settle();
    expect(log).toEqual(['bulk-1', 'bulk-2']);
    expect(queue.waiting).toEqual({ interactive: 2, bulk: 1 });
    for (const j of jobs) {
      j.done();
      await settle();
    }
    expect(log).toEqual(['bulk-1', 'bulk-2', 'login-1', 'login-2', 'bulk-3']);
    await expect(Promise.all(results)).resolves.toHaveLength(5);
    expect(queue.waiting).toEqual({ interactive: 0, bulk: 0 });
  });

  it('chờ quá giờ → báo bận và rời hàng; việc hàng loạt chờ tiếp; sau đó hàng vẫn chạy bình thường', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const log: string[] = [];
    const queue = new PasswordHashQueue(1, 5_000);
    const [slow, late, bulk, next] = ['slow', 'late', 'bulk', 'next'].map((name) => job(name, log));
    const running = queue.run(INTERACTIVE, slow!.work);
    const gaveUp = expect(queue.run(INTERACTIVE, late!.work)).rejects.toBeInstanceOf(PasswordHashBusyError);
    const waiting = queue.run(BULK, bulk!.work);

    await vi.advanceTimersByTimeAsync(5_000);
    await gaveUp;
    expect(queue.waiting).toEqual({ interactive: 0, bulk: 1 });

    const last = queue.run(INTERACTIVE, next!.work);
    for (const j of [slow, next, bulk]) j!.done();
    await expect(Promise.all([running, last, waiting])).resolves.toEqual(['slow', 'next', 'bulk']);
    expect(log).toEqual(['slow', 'next', 'bulk']);
  });

  it('việc lỗi vẫn trả lại lượt', async () => {
    const queue = new PasswordHashQueue(1, 5_000);
    const failed = queue.run(INTERACTIVE, () => Promise.reject(new Error('hỏng')));
    const next = queue.run(INTERACTIVE, async () => 'chạy');
    await expect(failed).rejects.toThrow('hỏng');
    await expect(next).resolves.toBe('chạy');
  });
});
