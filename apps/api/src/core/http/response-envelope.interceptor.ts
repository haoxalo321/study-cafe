import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { map, type Observable } from 'rxjs';
import { Paginated } from '../../common/pagination/paginated.js';

/**
 * Bọc kết quả handler thành envelope chuẩn:
 * - `Paginated` → `{ data: items, meta }`
 * - `undefined` (204) → không có body
 * - `StreamableFile` (tải file) → giữ nguyên
 * - còn lại → `{ data }`
 */
@Injectable()
export class ResponseEnvelopeInterceptor implements NestInterceptor {
  intercept(_ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((result: unknown) => {
        if (result === undefined || result instanceof StreamableFile) return result;
        if (result instanceof Paginated) return { data: result.items, meta: result.meta };
        return { data: result };
      }),
    );
  }
}
