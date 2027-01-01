import { existsSync, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { parseEnv } from 'node:util';

/** Lệnh chạy tay có cờ này thì làm việc với database thật. */
const REMOTE_FLAG = '--remote';
/** Tệp của `pnpm setup:production`. */
const REMOTE_ENV_FILE = '.env.production';

/** Hỏi ở cửa sổ lệnh. `askSecret` không hiện chữ đang gõ. */
export function createPrompt() {
  let muted = false;
  const output = new Writable({
    write(chunk: Buffer, _encoding, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    },
  });
  const prompt = createInterface({ input: process.stdin, output, terminal: true });
  return {
    ask: (question: string) => prompt.question(question),
    async askSecret(question: string): Promise<string> {
      process.stdout.write(question);
      muted = true;
      const answer = await prompt.question('');
      muted = false;
      process.stdout.write('\n');
      return answer;
    },
    close: () => prompt.close(),
  };
}

/** Có `--remote`: chuyển sang database thật. Chuỗi kết nối lấy từ tệp đã lưu, không có thì hỏi. */
export async function chooseDatabase({ askSecret }: Pick<ReturnType<typeof createPrompt>, 'askSecret'>) {
  if (!process.argv.includes(REMOTE_FLAG)) return;
  const saved = existsSync(REMOTE_ENV_FILE)
    ? parseEnv(readFileSync(REMOTE_ENV_FILE, 'utf8'))['DIRECT_URL']?.trim()
    : undefined;
  process.env['DIRECT_URL'] = saved || (await askSecret('Chuỗi kết nối direct của database: ')).trim();
}

/** Tên máy chủ và database đang dùng, không có tài khoản và mật khẩu. */
export function databaseName(): string {
  const { host, pathname } = new URL(process.env['DIRECT_URL'] ?? '');
  return `${host}${pathname}`;
}
