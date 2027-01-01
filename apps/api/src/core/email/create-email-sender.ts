import { EmailDriver, type EmailSenderPort } from '../../common/ports/email-sender.port.js';
import type { Env } from '../../config/env.js';
import { DisabledEmailSender, FileEmailSender } from './local-email-senders.js';
import { SmtpEmailSender } from './smtp-email-sender.js';

type EmailEnv = Pick<
  Env,
  | 'EMAIL_DRIVER'
  | 'EMAIL_FROM_NAME'
  | 'SMTP_HOST'
  | 'SMTP_PORT'
  | 'SMTP_USER'
  | 'SMTP_PASSWORD'
  | 'SMTP_TIMEOUT_MS'
>;

const MAIL_DIR = '.mail';

const EMAIL_SENDER_FACTORIES: Record<EmailDriver, (env: EmailEnv) => EmailSenderPort> = {
  [EmailDriver.DISABLED]: () => new DisabledEmailSender(),
  [EmailDriver.FILE]: () => new FileEmailSender(MAIL_DIR),
  [EmailDriver.SMTP]: (env) =>
    new SmtpEmailSender({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      // `env.ts` đã bắt buộc có tài khoản và mật khẩu khi chọn `smtp`.
      user: env.SMTP_USER ?? '',
      password: env.SMTP_PASSWORD ?? '',
      fromName: env.EMAIL_FROM_NAME,
      timeoutMs: env.SMTP_TIMEOUT_MS,
    }),
};

export const createEmailSender = (env: EmailEnv): EmailSenderPort =>
  EMAIL_SENDER_FACTORIES[env.EMAIL_DRIVER](env);
