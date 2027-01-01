import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  BUSINESS_TIME_ZONE,
  DEFAULT_LOCALE,
  EmailKind,
  EmailStatus,
  type Locale,
  LOCALE_FORMAT,
  LOCALES,
  WEB_ROUTES,
} from '@cafe/shared';
import { msg } from '../../../common/i18n/msg.js';
import { CLOCK, type ClockPort } from '../../../common/ports/clock.port.js';
import { EMAIL_SENDER, type EmailSenderPort } from '../../../common/ports/email-sender.port.js';
import { TRANSLATOR, type TranslatorPort } from '../../../common/ports/translator.port.js';
import { EmailLogNotFoundError, EmailNotResendableError } from '../domain/email-log.errors.js';
import { EmailTone, renderEmail } from './email-layout.js';
import { EMAIL_LOG_REPOSITORY, type EmailLogRepositoryPort } from './ports/email-log.repository.port.js';
import { WEB_ORIGIN } from './ports/web-origin.port.js';

export interface EmailRecipient {
  id: string;
  email: string;
  fullName: string;
  /** null = chưa chọn ngôn ngữ lần nào → tiếng Việt. */
  locale: Locale | null;
}

/** Mã đặt mật khẩu vừa tạo. */
export interface PasswordLink {
  token: string;
  expiresAt: Date;
}

interface EmailContent {
  tone: EmailTone;
  url: string;
  /** Hạn của liên kết, hoặc lúc mật khẩu vừa đổi. */
  time: Date;
}

const ERROR_MAX = 300;
const DATE_TIME = new Map(
  LOCALES.map((locale) => [
    locale,
    new Intl.DateTimeFormat(LOCALE_FORMAT[locale], {
      timeZone: BUSINESS_TIME_ZONE,
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }),
  ]),
);

/**
 * Cho module khác: gửi thư tài khoản (spec 01, ADR-008). Gọi SAU transaction, vì gửi thư có thể mất vài giây. Gửi không
 * được thì ghi lại và trả `false`, không ném lỗi.
 */
@Injectable()
export class EmailsFacade {
  private readonly logger = new Logger(EmailsFacade.name);

  constructor(
    @Inject(EMAIL_SENDER) private readonly sender: EmailSenderPort,
    @Inject(EMAIL_LOG_REPOSITORY) private readonly logs: EmailLogRepositoryPort,
    @Inject(TRANSLATOR) private readonly translator: TranslatorPort,
    @Inject(CLOCK) private readonly clock: ClockPort,
    @Inject(WEB_ORIGIN) private readonly webOrigin: string,
  ) {}

  invitation(to: EmailRecipient, link: PasswordLink): Promise<boolean> {
    return this.send(EmailKind.INVITATION, to, this.linkContent(link));
  }

  passwordReset(to: EmailRecipient, link: PasswordLink): Promise<boolean> {
    return this.send(EmailKind.PASSWORD_RESET, to, this.linkContent(link));
  }

  passwordChanged(to: EmailRecipient, time: Date): Promise<boolean> {
    return this.send(EmailKind.PASSWORD_CHANGED, to, {
      tone: EmailTone.ALERT,
      url: this.webOrigin + WEB_ROUTES.FORGOT_PASSWORD,
      time,
    });
  }

  /** Tài khoản nào đã nhận được thư mời gần nhất. */
  async invitationsSent(userIds: readonly string[]): Promise<Set<string>> {
    const latest = await this.logs.latest(userIds, EmailKind.INVITATION);
    return new Set(userIds.filter((id) => latest.get(id) === EmailStatus.SENT));
  }

  /** Email cần gửi lại là loại nào, của ai. Chỉ nhận email mới nhất của mỗi loại (spec 05 BR-3). */
  async resendTarget(logId: string): Promise<{ userId: string; kind: EmailKind }> {
    const log = await this.logs.find(logId);
    if (!log) throw new EmailLogNotFoundError();
    if (!log.isLatest) throw new EmailNotResendableError();
    return { userId: log.userId, kind: log.kind };
  }

  private linkContent({ token, expiresAt }: PasswordLink): EmailContent {
    return {
      tone: EmailTone.ACTION,
      url: `${this.webOrigin}${WEB_ROUTES.SET_PASSWORD}#${token}`,
      time: expiresAt,
    };
  }

  private async send(kind: EmailKind, to: EmailRecipient, content: EmailContent): Promise<boolean> {
    let error: string | null = null;
    try {
      await this.sender.send({
        to: { email: to.email, name: to.fullName },
        ...this.render(kind, to, content),
      });
    } catch (cause) {
      error = (cause instanceof Error ? cause.message : String(cause)).slice(0, ERROR_MAX);
      this.logger.warn(`Chưa gửi được email ${kind}: ${error}`);
    }
    await this.logs.add({
      userId: to.id,
      kind,
      status: error === null ? EmailStatus.SENT : EmailStatus.FAILED,
      error,
      createdAt: this.clock.now(),
    });
    return error === null;
  }

  private render(kind: EmailKind, to: EmailRecipient, { tone, url, time }: EmailContent) {
    // Theo ngôn ngữ của người nhận, không theo màn hình của người thao tác.
    const locale = to.locale ?? DEFAULT_LOCALE;
    const t = (message: string) => this.translator.text(message, locale);
    const shownTime = DATE_TIME.get(locale)?.format(time) ?? '';
    return renderEmail({
      locale,
      tagline: t(msg('emails.tagline')),
      tone,
      badge: t(msg(`emails.${kind}.badge`)),
      subject: t(msg(`emails.${kind}.subject`)),
      preheader: t(msg(`emails.${kind}.preheader`, { time: shownTime })),
      hello: t(msg('emails.hello', { name: to.fullName })),
      intro: t(msg(`emails.${kind}.intro`)),
      facts: [
        { label: t(msg('emails.login')), value: to.email },
        { label: t(msg(`emails.${kind}.time`)), value: shownTime },
      ],
      button: { label: t(msg(`emails.${kind}.button`)), url },
      copyLink: t(msg('emails.copyLink')),
      why: t(msg(`emails.${kind}.why`)),
    });
  }
}
