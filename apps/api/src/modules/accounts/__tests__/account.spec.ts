import { AccountStatus, Role } from '@cafe/shared';
import { SelfLockError, SelfRoleChangeError } from '../domain/account.errors.js';
import { Account } from '../domain/account.js';

const account = (props: Partial<ConstructorParameters<typeof Account>[0]> = {}) =>
  new Account({
    id: 'a',
    fullName: 'An',
    email: 'an@test.local',
    role: Role.OWNER,
    status: AccountStatus.ACTIVE,
    passwordHash: 'hash',
    locale: null,
    ...props,
  });

describe('Account', () => {
  it('BR-12: không tự khóa, không tự đổi vai trò, sửa tên của mình thì được', () => {
    expect(() => account().lock('a')).toThrow(SelfLockError);
    expect(() => account().update({ role: Role.STAFF }, 'a')).toThrow(SelfRoleChangeError);
    const own = account();
    own.update({ fullName: 'Bình', role: Role.OWNER }, 'a');
    expect(own).toMatchObject({ fullName: 'Bình', role: Role.OWNER });
  });

  it('chỉ gửi họ tên thì vai trò giữ nguyên', () => {
    const other = account();
    other.update({ fullName: 'Bình', role: undefined }, 'b');
    expect(other.role).toBe(Role.OWNER);
  });

  it('mở khóa trả về đúng trạng thái trước đó; tài khoản không bị khóa thì không đổi', () => {
    const invited = account({ passwordHash: null, status: AccountStatus.INVITED });
    invited.unlock();
    expect(invited.status).toBe(AccountStatus.INVITED);
    invited.lock('b');
    expect(invited.canSetPassword()).toBe(false);
    invited.unlock();
    expect(invited.status).toBe(AccountStatus.INVITED);
    invited.setPassword('hash');
    expect(invited.canSignIn()).toBe(true);
  });
});
