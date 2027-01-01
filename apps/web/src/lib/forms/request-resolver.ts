import { zodResolver } from '@hookform/resolvers/zod';
import type { FieldValues, Resolver } from 'react-hook-form';

type Schema = Parameters<typeof zodResolver>[0];

/**
 * Kiểm phần sẽ gửi đi (`toInput`) bằng schema của API, còn form giữ nguyên chữ trong ô. Dùng khi ô nhập khác dạng với
 * dữ liệu gửi đi (ô trống ↔ null, mục chỉ có trên màn hình). Nơi gửi gọi lại `toInput`.
 */
export const requestResolver =
  <T extends FieldValues>(schema: Schema, toInput: (values: T) => unknown): Resolver<T> =>
  async (values, context, options) => {
    const checked = await zodResolver(schema)(toInput(values) as never, context, options as never);
    return Object.keys(checked.errors).length > 0 ? (checked as never) : { values, errors: {} };
  };
