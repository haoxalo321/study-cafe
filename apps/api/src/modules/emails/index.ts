// Public API của module emails. Module khác chỉ import từ file này.
export { EmailsModule } from './emails.module.js';
export { EmailNotResendableError } from './domain/email-log.errors.js';
export { EmailsFacade, type PasswordLink } from './application/emails.facade.js';
