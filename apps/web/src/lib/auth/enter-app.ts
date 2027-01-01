import { ROUTES } from '@/config/routes';

/**
 * Vào hệ thống sau khi vừa có phiên mới. Tải trang mới, không chuyển trang trong ứng dụng: khi phiên cũ hết hạn, Next đã
 * nhớ sẵn "trang này chuyển về đăng nhập", nên chuyển trong ứng dụng sẽ quay lại đúng trang đăng nhập.
 */
export const enterApp = (target: string = ROUTES.HOME): void => window.location.replace(target);
