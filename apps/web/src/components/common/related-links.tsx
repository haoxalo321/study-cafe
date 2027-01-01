import { ChevronRight, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { SectionCard } from './detail';
import { IconTile } from '@/components/common/icon-tile';
import { Tone } from '@/components/common/status-badge';

export interface RelatedLink {
  href: string;
  icon: LucideIcon;
  label: string;
  value: string | null;
}

/** Khối "Liên quan" ở cột phụ trang chi tiết: link tới bản ghi liên kết (bàn, món...). Truyền `false` để bỏ qua mục. */
export function RelatedLinks({
  title,
  items,
}: {
  title?: string;
  items: (RelatedLink | false | null | '')[];
}) {
  const t = useTranslations('common');
  const links = items.filter((item): item is RelatedLink => !!item);
  if (links.length === 0) return null;
  return (
    <SectionCard title={title ?? t('related')} flush>
      <ul className="divide-y">
        {links.map(({ href, icon: Icon, label, value }) => (
          <li key={href}>
            <Link
              href={href}
              className="hover:bg-muted/50 group flex items-center gap-3 px-5 py-3 transition-colors"
            >
              <IconTile tone={Tone.NEUTRAL} className="size-8 rounded-lg">
                <Icon className="size-4" aria-hidden />
              </IconTile>
              <span className="min-w-0 flex-1">
                <span className="text-muted-foreground block text-xs">{label}</span>
                <span className="line-clamp-2 text-sm font-medium">{value}</span>
              </span>
              <ChevronRight
                className="text-muted-foreground/50 group-hover:text-primary size-4"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}
