import { createTransport, type Transporter } from 'nodemailer';
import type { EmailSenderPort, OutgoingEmail } from '../../common/ports/email-sender.port.js';

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  fromName: string;
  /** Giới hạn cho từng bước: kết nối, chào, mỗi lần chờ trả lời. */
  timeoutMs: number;
}

/** Cổng mã hóa ngay từ đầu. Cổng khác thì bắt buộc nâng lên TLS trước khi gửi mật khẩu. */
const IMPLICIT_TLS_PORT = 465;

/** Gửi qua SMTP, hiện dùng Gmail (ADR-008). Gmail luôn gửi bằng địa chỉ của chính tài khoản. */
export class SmtpEmailSender implements EmailSenderPort {
  private readonly transport: Transporter;

  constructor(private readonly config: SmtpConfig) {
    const { host, port, user, password, timeoutMs } = config;
    const secure = port === IMPLICIT_TLS_PORT;
    this.transport = createTransport({
      host,
      port,
      secure,
      requireTLS: !secure,
      auth: { user, pass: password },
      connectionTimeout: timeoutMs,
      greetingTimeout: timeoutMs,
      socketTimeout: timeoutMs,
    });
  }

  async send({ to, subject, html, text }: OutgoingEmail): Promise<void> {
    await this.transport.sendMail({
      from: { name: this.config.fromName, address: this.config.user },
      to: { name: to.name, address: to.email },
      subject,
      html,
      text,
    });
  }
}
