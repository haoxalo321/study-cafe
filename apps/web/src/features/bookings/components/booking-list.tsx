'use client';

import { type BookingItem, BookingStatus, bookingStatus, foldText } from '@cafe/shared';
import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ListCard } from '@/components/common/list-card';
import { SearchInput } from '@/components/common/search-input';
import { cn } from '@/lib/utils';
import { EXPECTED_STATUSES } from '../booking-look';
import { BookingRow } from './booking-row';

/** Khách đang chờ nằm trên cùng, lượt đã xong xuống cuối và gập sẵn (spec 07 §6). */
const GROUPS = [
  { key: 'expected', statuses: EXPECTED_STATUSES, isDone: false },
  { key: 'booked', statuses: [BookingStatus.BOOKED], isDone: false },
  { key: 'arrived', statuses: [BookingStatus.ARRIVED], isDone: true },
  { key: 'ended', statuses: [BookingStatus.NO_SHOW, BookingStatus.CANCELLED], isDone: true },
] as const satisfies readonly { key: string; statuses: readonly BookingStatus[]; isDone: boolean }[];
const HEADING_CLASS = 'flex flex-1 items-center gap-2 px-5 py-2 text-left max-md:px-4';
type GroupKey = (typeof GROUPS)[number]['key'];

/** "minh an" tìm theo tên, "12" hoặc "chỗ 12" tìm thêm đúng số chỗ đó. */
function finder(search: string) {
  const text = foldText(search);
  const number = Number(/^(?:cho\s*)?(\d+)$/.exec(text)?.[1]);
  return ({ guestName, seats }: BookingItem) =>
    foldText(guestName ?? '').includes(text) || seats.some((seat) => seat.number === number);
}

/** Danh sách lượt giữ trong ngày, theo nhóm rồi theo giờ. */
export function BookingList({
  items,
  now,
  selectedId,
  onOpen,
  onSelect,
  onEdit,
  onMove,
}: {
  items: readonly BookingItem[];
  now: number;
  selectedId: string | undefined;
  onOpen: (id: string) => void;
  onSelect: (id: string) => void;
  onEdit: (booking: BookingItem) => void;
  onMove: (booking: BookingItem) => void;
}) {
  const t = useTranslations('bookings');
  const [search, setSearch] = useState('');
  const [unfolded, setUnfolded] = useState<readonly GroupKey[]>([]);
  const found = items.filter(finder(search));
  const guests = items.reduce((sum, { guestCount }) => sum + guestCount, 0);
  const groups = GROUPS.map(({ key, statuses, isDone }) => ({
    key,
    statuses,
    isDone,
    bookings: found.filter((item) =>
      (statuses as readonly BookingStatus[]).includes(bookingStatus(item, now)),
    ),
  })).filter(({ bookings }) => bookings.length > 0);
  // Đang tìm, hoặc cả ngày đã xong: không còn gì cần nhường chỗ nên mở hết.
  const canFold = search === '' && groups.some(({ isDone }) => !isDone);

  return (
    <ListCard
      toolbar={
        items.length > 0 && (
          <>
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder={t('search')}
              className="w-52 max-sm:w-full"
            />
            <p className="text-muted-foreground ml-auto text-sm tabular-nums">
              {t('summary', { bookings: items.length, guests })}
            </p>
          </>
        )
      }
    >
      {groups.length === 0 ? (
        <p role="status" className="text-muted-foreground px-5 py-14 text-center text-sm">
          {t(items.length > 0 ? 'notFound' : 'empty')}
        </p>
      ) : (
        groups.map(({ key, statuses, bookings, isDone }) => {
          const isFolded = canFold && isDone && !unfolded.includes(key);
          // Gập thì vẫn hiển thị lượt đang chọn, như menu bên.
          const shown = isFolded ? bookings.filter(({ id }) => id === selectedId) : bookings;
          const heading = (
            <>
              {t(`group.${key}`)}
              <span className="text-muted-foreground font-normal tabular-nums">{bookings.length}</span>
            </>
          );
          return (
            <section key={key} aria-labelledby={`bookings-${key}`} className="border-b last:border-b-0">
              <h3 id={`bookings-${key}`} className="bg-muted/50 flex text-sm font-semibold">
                {canFold && isDone ? (
                  <button
                    type="button"
                    aria-expanded={!isFolded}
                    onClick={() =>
                      setUnfolded(isFolded ? [...unfolded, key] : unfolded.filter((other) => other !== key))
                    }
                    className={cn(
                      HEADING_CLASS,
                      'hover:bg-muted focus-visible:ring-ring/50 outline-none focus-visible:ring-3 focus-visible:ring-inset max-md:min-h-11',
                    )}
                  >
                    {heading}
                    <ChevronDown
                      className={cn('size-4 shrink-0 transition-transform', isFolded && '-rotate-90')}
                      aria-hidden
                    />
                  </button>
                ) : (
                  <span className={HEADING_CLASS}>{heading}</span>
                )}
              </h3>
              <ul className="divide-y">
                {shown.map((booking) => (
                  <BookingRow
                    key={booking.id}
                    booking={booking}
                    now={now}
                    selected={booking.id === selectedId}
                    // Nhóm chỉ gồm một trạng thái thì tiêu đề đã nói rồi.
                    showStatus={statuses.length > 1}
                    onOpen={() => onOpen(booking.id)}
                    onSelect={() => onSelect(booking.id)}
                    onEdit={() => onEdit(booking)}
                    onMove={() => onMove(booking)}
                  />
                ))}
              </ul>
            </section>
          );
        })
      )}
    </ListCard>
  );
}
