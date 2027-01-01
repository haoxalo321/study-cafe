import { useTranslations } from 'next-intl';

/** Khoảng trắng rộng bằng nửa chữ (en space): xuống dòng thì mất đi, chữ không bị thụt vào như khi dùng lề. */
const GAP = '\u2002';

/** Chữ "Không bắt buộc" đứng sau tên ô hoặc tên mục: nhỏ và nhạt để không lẫn với tên. Ô bắt buộc thì không ghi gì. */
export function OptionalMark() {
  const t = useTranslations('common');
  return (
    <>
      {GAP}
      <span className="text-muted-foreground text-xs font-normal tracking-normal whitespace-nowrap">
        {t('optional')}
      </span>
    </>
  );
}
