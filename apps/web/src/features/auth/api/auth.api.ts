import {
  API_ROUTES,
  apiUrl,
  type ChangePasswordInput,
  type CurrentUser,
  type ForgotPasswordInput,
  type LoginInput,
  type SetPasswordInput,
  type SetPasswordTarget,
} from '@cafe/shared';
import { apiRequest } from '@/lib/api/http-client';

/** Email mang giữa các trang đăng nhập, quên mật khẩu, đặt mật khẩu để không phải nhập lại. */
export const LOGIN_EMAIL_KEY = ['auth', 'login-email'] as const;

export const authKeys = {
  setPasswordLink: (token: string | null) => ['auth', 'set-password', token] as const,
};

/** Chưa đăng nhập cũng gọi được: 401 là câu trả lời của chính thao tác, không phải phiên hết hạn. */
const post = <T>(route: Parameters<typeof apiUrl>[0], body?: object) =>
  apiRequest<T>(apiUrl(route), { method: 'POST', body, handle401: true });

export const authApi = {
  login: (input: LoginInput) => post<CurrentUser>(API_ROUTES.AUTH_LOGIN, input),
  logout: () => post<void>(API_ROUTES.AUTH_LOGOUT),
  forgotPassword: (input: ForgotPasswordInput) => post<void>(API_ROUTES.AUTH_FORGOT_PASSWORD, input),
  checkSetPasswordLink: (token: string) =>
    post<SetPasswordTarget>(API_ROUTES.AUTH_SET_PASSWORD_CHECK, { token }),
  setPassword: (input: SetPasswordInput) => post<void>(API_ROUTES.AUTH_SET_PASSWORD, input),
  changePassword: (input: ChangePasswordInput) =>
    apiRequest<void>(apiUrl(API_ROUTES.AUTH_CHANGE_PASSWORD), { method: 'POST', body: input }),
};
