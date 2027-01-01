import type { NestExpressApplication } from '@nestjs/platform-express';
import { API_PREFIX, API_ROUTES } from '@cafe/shared';
import cookieParser from 'cookie-parser';
import type { RequestHandler } from 'express';
import helmet from 'helmet';
import type { Env } from './config/env.js';
import { rejectCrossSite } from './core/http/cross-site.js';
import { requestLog } from './core/logger/request-log.js';

/** Vercel đọc nhầm kiểu của `helmet` theo bản CommonJS và báo không gọi được. Lúc chạy vẫn là bản ESM. */
const securityHeaders = helmet as unknown as () => RequestHandler;

/**
 * Cấu hình HTTP dùng chung cho app thật (main.ts) và app trong e2e test. Không bật CORS: trình duyệt chỉ gọi địa chỉ
 * web, web chuyển tiếp sang API (ADR-006).
 */
export function configureApp(app: NestExpressApplication, env: Env): void {
  // Đầu tiên: mọi request đều có mã và dòng log, kể cả khi bước sau từ chối.
  app.use(requestLog);
  app.setGlobalPrefix(API_PREFIX, { exclude: [API_ROUTES.HEALTH, API_ROUTES.HEALTH_READY] });
  app.use(securityHeaders());
  app.use(rejectCrossSite(env.WEB_ORIGIN));
  app.use(cookieParser());
  app.enableShutdownHooks();
}
