import { AccountStatus, type Locale, type Role, type UpdateAccountInput } from '@cafe/shared';
import { withoutUndefined } from '../../../common/utils/without-undefined.js';
import { SelfLockError, SelfRoleChangeError } from './account.errors.js';

export interface AccountProps {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  status: AccountStatus;
  /** null = chưa đặt mật khẩu. */
  passwordHash: string | null;
  /** null = chưa chọn. */
  locale: Locale | null;
}

/** Tài khoản của chủ quán hoặc nhân viên (spec 01). */
export class Account {
  constructor(private props: AccountProps) {}

  get id(): string {
    return this.props.id;
  }
  get fullName(): string {
    return this.props.fullName;
  }
  get email(): string {
    return this.props.email;
  }
  get role(): Role {
    return this.props.role;
  }
  get status(): AccountStatus {
    return this.props.status;
  }
  get passwordHash(): string | null {
    return this.props.passwordHash;
  }

  get locale(): Locale | null {
    return this.props.locale;
  }

  canSignIn(): boolean {
    return this.props.status === AccountStatus.ACTIVE;
  }

  isInvited(): boolean {
    return this.props.status === AccountStatus.INVITED;
  }

  /** Nhận liên kết đặt mật khẩu qua email: cả người chưa kịp đặt lần đầu, trừ tài khoản đã khóa. */
  canSetPassword(): boolean {
    return this.props.status !== AccountStatus.LOCKED;
  }

  /** `actorId`: người đang thao tác. Không tự đổi vai trò của mình (spec 01 BR-12). */
  update(patch: UpdateAccountInput, actorId: string): void {
    if (patch.role && patch.role !== this.props.role && actorId === this.props.id)
      throw new SelfRoleChangeError();
    this.props = { ...this.props, ...withoutUndefined(patch) };
  }

  lock(actorId: string): void {
    if (actorId === this.props.id) throw new SelfLockError();
    this.props = { ...this.props, status: AccountStatus.LOCKED };
  }

  /** Chưa từng đặt mật khẩu thì quay về chờ đặt mật khẩu. */
  unlock(): void {
    if (this.props.status !== AccountStatus.LOCKED) return;
    this.props = {
      ...this.props,
      status: this.props.passwordHash ? AccountStatus.ACTIVE : AccountStatus.INVITED,
    };
  }

  /** Đặt mật khẩu lần đầu thì tài khoản bắt đầu hoạt động (spec 01 BR-2). */
  setPassword(passwordHash: string): void {
    this.props = { ...this.props, passwordHash, status: AccountStatus.ACTIVE };
  }
}
