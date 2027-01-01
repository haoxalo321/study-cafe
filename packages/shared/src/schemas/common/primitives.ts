import { validationText } from '../../i18n/message-ref.js';
import { z } from 'zod';
import './zod-locale.js';
import { PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX } from '../../constants/pagination.js';
import { parseSort, type SortSpec } from '../../constants/sort.js';

/** Chưa chọn gì ở ô chọn → nhắc chọn; giá trị sai dạng → lỗi định danh. */
export const uuidSchema = z.uuid({
  error: ({ input }) => validationText(input === '' || input === undefined ? 'pick' : 'id'),
});
/** Ô chọn có lựa chọn "trống" (form gửi `''`) → bỏ qua. */
export const optionalUuid = z.union([z.literal('').transform(() => undefined), uuidSchema]).optional();

/** Id chọn từ ô chọn trên form: trống → báo đúng việc cần làm ("Chọn nhân viên…"), không báo lỗi kỹ thuật. */
export const pickedIdSchema = (message: string) => z.uuid({ error: message });

/** Ngày lịch `YYYY-MM-DD` (không giờ, không múi giờ). */
/** Ô ngày bắt buộc: trống → "Chọn ngày" (không lộ định dạng kỹ thuật); sai định dạng → không hợp lệ. */
export const dateOnlySchema = z.iso.date({
  error: (issue) =>
    issue.input === '' || issue.input === undefined
      ? validationText('dateRequired')
      : validationText('dateInvalid'),
});
/** Ngày tùy chọn từ ô date của form: `''` = bỏ trống. */
export const optionalDateOnly = z
  .union([z.literal('').transform(() => undefined), dateOnlySchema])
  .optional();

/** Địa chỉ email để đăng nhập: luôn đổi về chữ thường. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, { error: validationText('emailRequired') })
  .pipe(z.email({ error: validationText('email') }).max(254));

/** Mã danh mục: chữ, số, `-`; tự chuyển IN HOA. */
export const codeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{2,20}$/, { error: validationText('code') });

/** Ô để trống: nói việc cần làm, không nói giới hạn ký tự. */
const REQUIRED = validationText('required');

export const nameSchema = z
  .string()
  .trim()
  .overwrite((v) => v.replace(/\s+/g, ' '))
  .min(2, { error: (issue) => (issue.input === '' ? REQUIRED : validationText('minLength', { min: 2 })) })
  .max(200, { error: validationText('maxLength', { max: 200 }) });

/** Chữ bắt buộc nhập. */
export const requiredText = (max: number) =>
  z
    .string()
    .trim()
    .min(1, { error: REQUIRED })
    .max(max, { error: validationText('maxLength', { max }) });

/** Chuỗi tùy chọn: rỗng → undefined. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: validationText('maxLength', { max }) })
    .transform((v) => (v === '' ? undefined : v))
    .optional();

/**
 * Field tùy chọn khi SỬA (PATCH): `''` hoặc `null` → `null` (xóa giá trị); không gửi → `undefined` (giữ nguyên).
 * Dùng thay `optionalText` trong schema sửa để người dùng xóa được giá trị cũ.
 */
export const clearableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: validationText('maxLength', { max }) })
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional();

/** Như `clearableText` nhưng giá trị khác rỗng phải qua `schema` (vd email, url, MST). */
export const clearable = <T extends z.ZodType<string>>(schema: T) =>
  z.union([z.literal('').transform(() => null), z.null(), schema]).optional();

const SEARCH_MAX = 100;
/** Ô tìm: bỏ khoảng trắng thừa giữa các từ, thường do sao chép. */
const searchText = z
  .string()
  .trim()
  .max(SEARCH_MAX, { error: validationText('maxLength', { max: SEARCH_MAX }) })
  .transform((text) => text.replace(/\s+/g, ' ') || undefined)
  .optional();

export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(PAGE_SIZE_MAX).default(PAGE_SIZE_DEFAULT),
  search: searchText,
});

export type PageQuery = z.infer<typeof pageQuerySchema>;

/** `?sort=<field>:<asc|desc>` với field thuộc `fields` (vd `InternshipSortField`) → SortSpec; không gửi → undefined. */
export const sortQuery = <F extends string>(fields: Record<string, F>) => {
  const allowed = Object.values(fields);
  return z
    .string()
    .transform((value, ctx): SortSpec<F> => {
      const sort = parseSort(value, allowed);
      if (!sort) {
        ctx.addIssue({ code: 'custom', message: validationText('sort') });
        return z.NEVER;
      }
      return sort;
    })
    .optional();
};

/** Query string boolean: "true"/"false". */
export const queryBoolean = z.stringbool().optional();

/** Boolean của form có thể gửi JSON (true/false) hoặc multipart ("true"/"false"); không gửi → false. */
export const formBoolean = z.union([z.boolean(), z.stringbool()]).default(false);

/** "www.congty.vn": người dùng thường gõ thiếu phần đầu. */
const BARE_DOMAIN = /^[^\s/:@.]+(\.[^\s/:@.]+)+(\/\S*)?$/;
/** Đường dẫn web — chỉ nhận `http(s)://` (không `javascript:`...), gõ thiếu thì tự thêm `https://`. */
export const httpUrlSchema = z
  .string()
  .trim()
  .transform((value) => (BARE_DOMAIN.test(value) ? `https://${value}` : value))
  .pipe(z.string().max(500, { error: validationText('maxLength', { max: 500 }) }))
  .pipe(z.url({ protocol: /^https?$/, error: validationText('url') }));

/** SĐT về 1 dạng (bỏ khoảng trắng, dấu chấm, gạch; +84 → 0) để báo trùng đúng. */
const normalizePhone = (value: string) => value.replace(/[\s.\-()]/g, '').replace(/^\+84/, '0');
export const phoneSchema = z
  .string()
  .trim()
  .max(20, { error: validationText('maxLength', { max: 20 }) })
  .transform(normalizePhone)
  .pipe(z.string().regex(/^\+?\d{6,15}$/, { error: validationText('phone') }));

/** Số điện thoại bắt buộc: bỏ trống báo "Vui lòng nhập", gõ sai mới báo sai định dạng. */
export const requiredPhoneSchema = requiredText(20).pipe(phoneSchema);

/** Ô không bắt buộc có định dạng riêng (điện thoại, email): rỗng → undefined. */
export const optionalOf = <T extends z.ZodType<string>>(schema: T) =>
  z.union([z.literal('').transform(() => undefined), schema]).optional();

/** Đường dẫn tùy chọn khi tạo: rỗng → undefined. */
export const optionalHttpUrl = z.union([z.literal('').transform(() => undefined), httpUrlSchema]).optional();

/** Lý do bắt buộc khi từ chối / hủy. */
export const reasonSchema = z
  .string()
  .trim()
  .min(5, { error: validationText('reasonMin', { min: 5 }) })
  .max(1000, { error: validationText('maxLength', { max: 1000 }) });

/** Ghi chú tùy chọn kèm thao tác chuyển trạng thái. */
export const noteSchema = optionalText(1000);
