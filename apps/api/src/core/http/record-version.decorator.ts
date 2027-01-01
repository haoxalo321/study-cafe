import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { RECORD_VERSION_HEADER } from '@cafe/shared';
import type { Request } from 'express';
import type { SeenVersion } from '../../common/ports/record-version.port.js';

/** Phiên bản bản ghi người dùng đang nhìn thấy, từ header. */
export const RecordVersion = createParamDecorator((_: unknown, ctx: ExecutionContext): SeenVersion =>
  ctx.switchToHttp().getRequest<Request>().header(RECORD_VERSION_HEADER),
);
