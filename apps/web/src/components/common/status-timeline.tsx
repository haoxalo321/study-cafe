import { ToneDot, type Tone } from '@/components/common/status-badge';
import { MoreLink } from '@/components/common/more-link';
import { RelativeTime } from '@/components/common/relative-time';

export interface TimelineEntry {
  id: string;
  title: string;
  tone: Tone;
  actorName: string;
  createdAt: string;
  note: string | null;
  /** Link xem chi tiết mốc này. */
  link?: { href: string; label: string };
}

/** Lịch sử chuyển trạng thái (mới nhất trên cùng): chấm màu theo Tone, ai làm, lúc nào (tương đối, rê chuột xem giờ đầy đủ), ghi chú. Nhận log cũ → mới. */
export function StatusTimeline({ entries, empty }: { entries: TimelineEntry[]; empty?: string }) {
  if (entries.length === 0 && empty) return <p className="text-muted-foreground text-sm">{empty}</p>;
  return (
    <ol className="space-y-0">
      {[...entries].reverse().map((entry, index, all) => (
        <li key={entry.id} className="relative flex gap-4 pb-6 last:pb-0">
          {index < all.length - 1 && (
            <span aria-hidden className="bg-border absolute top-4 left-[5px] h-full w-px" />
          )}
          <ToneDot tone={entry.tone} className="ring-background relative mt-1 size-[11px] ring-4" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium">{entry.title}</div>
            <div className="text-muted-foreground text-xs">
              {entry.actorName} · <RelativeTime value={entry.createdAt} />
            </div>
            {entry.note && (
              <p className="bg-muted/60 mt-2 rounded-md px-3 py-2 text-sm break-words whitespace-pre-line">
                {entry.note}
              </p>
            )}
            {entry.link && (
              <div className="mt-2">
                <MoreLink href={entry.link.href}>{entry.link.label}</MoreLink>
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
