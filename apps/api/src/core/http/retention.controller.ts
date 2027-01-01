import { timingSafeEqual } from 'node:crypto';
import { Controller, Get, Headers, Inject } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { API_ROUTES, ErrorCode } from '@cafe/shared';
import { NotFoundError } from '../../common/errors/domain-error.js';
import { msg } from '../../common/i18n/msg.js';
import { ENV, type Env } from '../../config/env.js';
import { Public } from '../auth/decorators.js';
import { DataRetention } from '../database/data-retention.js';

const sameText = (a: string, b: string): boolean => {
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  return left.length === right.length && timingSafeEqual(left, right);
};

/**
 * Vercel Cron gọi mỗi ngày (`vercel.json`), kèm `Authorization: Bearer <CRON_SECRET>`. Không có phiên đăng nhập nên kiểm
 * bằng khóa này; chưa đặt khóa hoặc khóa sai thì trả lời như đường dẫn không tồn tại.
 */
@ApiExcludeController()
@Controller()
export class RetentionController {
  constructor(
    private readonly retention: DataRetention,
    @Inject(ENV) private readonly env: Env,
  ) {}

  @Public()
  @Get(API_ROUTES.JOB_RETENTION)
  run(@Headers('authorization') authorization = ''): ReturnType<DataRetention['run']> {
    const secret = this.env.CRON_SECRET;
    if (!secret || !sameText(authorization, `Bearer ${secret}`))
      throw new NotFoundError(ErrorCode.NOT_FOUND, msg('common.http.notFound'));
    return this.retention.run();
  }
}
