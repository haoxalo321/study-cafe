import {
  type CallHandler,
  type ExecutionContext,
  Inject,
  Injectable,
  type NestInterceptor,
  UseInterceptors,
} from '@nestjs/common';
import { ErrorCode, IDEMPOTENCY_KEY_HEADER, uuidSchema } from '@cafe/shared';
import { from, lastValueFrom, type Observable } from 'rxjs';
import { ValidationError } from '../../common/errors/domain-error.js';
import { TRANSACTION, type TransactionPort } from '../../common/ports/transaction.port.js';
import type { AuthenticatedRequest } from '../auth/decorators.js';
import { IdempotencyKeys } from '../database/idempotency-keys.js';
import { msg } from '../../common/i18n/msg.js';

const MULTIPART = 'multipart/form-data';

/** Khóa, dữ liệu được tạo và câu trả lời nằm chung 1 transaction: cùng có hoặc cùng không. */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  constructor(
    private readonly keys: IdempotencyKeys,
    @Inject(TRANSACTION) private readonly transactions: TransactionPort,
  ) {}

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    const key = req.header(IDEMPOTENCY_KEY_HEADER);
    // Có file: không giữ transaction trong lúc đẩy file lên kho.
    if (key === undefined || req.is(MULTIPART)) return next.handle();
    if (!uuidSchema.safeParse(key).success) {
      throw new ValidationError(ErrorCode.VALIDATION_FAILED, msg('common.record.badKey'));
    }
    if (!req.actor) throw new Error('@Idempotent dùng trên endpoint @Public: sai cấu hình');
    const request = {
      userId: req.actor.id,
      key,
      route: `${req.method} ${req.path}`,
      body: req.body as unknown,
    };

    return from(
      this.transactions.run(async () => {
        const done = await this.keys.claim(request);
        if (done) return done.response;
        const result: unknown = await lastValueFrom(next.handle(), { defaultValue: undefined });
        await this.keys.complete(request, result);
        return result;
      }),
    );
  }
}

/**
 * Endpoint tạo dữ liệu: gửi lại cùng `Idempotency-Key` → trả câu trả lời lần đầu, không tạo thêm. Handler chạy trọn
 * trong 1 transaction → không gọi dịch vụ ngoài trong đó.
 */
export const Idempotent = () => UseInterceptors(IdempotencyInterceptor);
