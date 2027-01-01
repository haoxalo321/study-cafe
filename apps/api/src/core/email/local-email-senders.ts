import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Logger } from '@nestjs/common';
import type { EmailSenderPort, OutgoingEmail } from '../../common/ports/email-sender.port.js';

/** `EMAIL_DRIVER=disabled`. */
export class DisabledEmailSender implements EmailSenderPort {
  send(): Promise<void> {
    return Promise.reject(new Error('EMAIL_DRIVER=disabled'));
  }
}

/** `EMAIL_DRIVER=file`, chỉ ở máy dev: mở tệp bằng trình duyệt để xem thư và dùng liên kết trong thư. */
export class FileEmailSender implements EmailSenderPort {
  private readonly logger = new Logger(FileEmailSender.name);

  constructor(private readonly dir: string) {}

  async send({ to, subject, html }: OutgoingEmail): Promise<void> {
    const name = `${Date.now()}-${to.email.replace(/[^a-z0-9.@-]/g, '_')}.html`;
    const path = resolve(join(this.dir, name));
    await mkdir(this.dir, { recursive: true });
    await writeFile(path, html);
    this.logger.log(`${subject}: ${path}`);
  }
}
