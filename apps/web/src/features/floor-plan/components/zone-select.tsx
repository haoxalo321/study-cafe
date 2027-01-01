import type { ZoneRow } from '@cafe/shared';
import { useTranslations } from 'next-intl';
import { OptionSelect } from '@/components/common/option-select';

const toOption = ({ id, name }: ZoneRow) => ({ value: id, label: name });

export function ZoneSelect({
  zones,
  value,
  onChange,
}: {
  zones: readonly ZoneRow[];
  value: string | undefined;
  onChange: (zoneId: string | undefined) => void;
}) {
  const t = useTranslations('floor-plan');
  return (
    <OptionSelect
      value={value}
      onChange={onChange}
      options={zones.map(toOption)}
      allLabel={t('allZones')}
      className="w-56 max-sm:w-full"
    />
  );
}
