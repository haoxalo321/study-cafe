import type { AuditEntity, AuditLogItem, AuditValue } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { formatDate } from '@/lib/format';
import { useFormat } from '@/lib/i18n/use-format';
import { type AuditField, VALUE_LABEL_GROUPS } from '../value-labels';

/** Số mục đã đổi kể tên trên một dòng của danh sách. */
const NAMED_FIELDS = 3;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T/;

/** Đổi tên cột và giá trị trong nhật ký thành chữ người dùng đọc được. */
export function useAuditText() {
  const { formatDateTime } = useFormat();
  const t = useTranslations('audit-log');
  const label = useTranslations('label');
  const fieldName = (field: string) => t(`field.${field as AuditField}`);

  function valueLabel(entity: AuditEntity, field: string, value: string): string {
    const group = VALUE_LABEL_GROUPS[entity][field as AuditField];
    if (!group) return value;
    const key = `${group}.${value}` as Parameters<typeof label>[0];
    // check-allow i18n-unused: nhóm nhãn lấy từ bảng `VALUE_LABEL_GROUPS`, kiểu đã kiểm tên nhóm
    return label.has(key) ? label(key) : value;
  }

  function valueText(entity: AuditEntity, field: string, value: AuditValue): string {
    if (value === null || value === '' || (Array.isArray(value) && value.length === 0)) return t('blank');
    if (typeof value === 'boolean') return t(value ? 'yes' : 'no');
    if (Array.isArray(value)) return value.map((v) => valueLabel(entity, field, v)).join(', ');
    if (typeof value === 'number') return String(value);
    if (DATE.test(value)) return formatDate(value);
    return TIMESTAMP.test(value) ? formatDateTime(value) : valueLabel(entity, field, value);
  }

  /** "Họ tên, Vai trò và 2 mục khác". */
  function changedFields({ changes }: AuditLogItem): string {
    const names = changes.map((c) => fieldName(c.field));
    if (names.length <= NAMED_FIELDS) return names.join(', ');
    return t('more', {
      fields: names.slice(0, NAMED_FIELDS).join(', '),
      count: names.length - NAMED_FIELDS,
    });
  }

  /** Tên của đối tượng; không có tên riêng thì gọi theo loại dữ liệu. */
  const recordName = ({ label: name, entity }: AuditLogItem): string => name ?? t(`entity.${entity}`);

  return { fieldName, valueText, changedFields, recordName };
}
