// Public API của module emails. Module khác chỉ import từ file này.
export { EmailsModule } from './emails.module.js';
export { EmailsFacade, type PasswordLink } from './application/emails.facade.js';
