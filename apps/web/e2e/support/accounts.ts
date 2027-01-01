/** Mật khẩu của tài khoản mẫu (`apps/api/prisma/seed.ts`). */
export const PASSWORD = 'Cafe@12345';

export interface Account {
  key: string;
  label: string;
  email: string;
  fullName: string;
}

/** Tài khoản có sẵn trong dữ liệu mẫu. Bài nào đổi mật khẩu, khóa tài khoản thì tự tạo tài khoản riêng. */
export const ACCOUNT = {
  OWNER: { key: 'owner', label: 'chủ quán', email: 'owner@cafe.local', fullName: 'Chủ quán mẫu' },
  STAFF: { key: 'staff', label: 'nhân viên', email: 'staff@cafe.local', fullName: 'Nhân viên mẫu' },
} as const satisfies Record<string, Account>;

/** Phiên đăng nhập đã lưu (`login.setup.ts`) để các bài test không phải đăng nhập lại. */
export const sessionFile = ({ key }: Account) => `test-results/ui/sessions/${key}.json`;
