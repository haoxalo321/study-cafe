import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from '@playwright/test';

export interface Mail {
  html: string;
  /** Liên kết có mã trong thư. */
  link?: string;
}

/** Thư đã gửi tới địa chỉ này, cũ trước mới sau (`EMAIL_DRIVER=file`, tên tệp bắt đầu bằng thời điểm gửi). */
function mailsTo(email: string): Mail[] {
  const dir = process.env.UI_MAIL_DIR!;
  if (!existsSync(dir)) return [];
  return (
    readdirSync(dir)
      .filter((name) => name.endsWith(`-${email}.html`))
      .sort()
      .map((name) => readFileSync(join(dir, name), 'utf8'))
      // Tệp vừa tạo, API chưa ghi xong thì chưa tính là một thư.
      .filter((html) => html.includes('</html>'))
      .map((html) => ({ html, link: /https?:\/\/[^\s"<]+#[\w-]+/.exec(html)?.[0] }))
  );
}

/** Chờ đủ `count` thư rồi trả thư mới nhất. */
export async function nextMail(email: string, count = 1): Promise<Mail> {
  await expect.poll(() => mailsTo(email).length, { message: `thư gửi ${email}` }).toBe(count);
  return mailsTo(email).at(-1)!;
}
