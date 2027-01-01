import { foldText } from '../constants/text.js';
import type { FloorPlanData, SeatRow } from '../schemas/floor-plan/floor-plan.schema.js';

export interface SeatWish {
  guestCount: number;
  /** Loại bàn và ghi chú, nguyên chữ khách yêu cầu. */
  seatRequest: string;
  note: string;
}
export interface SeatSuggestion {
  seatIds: string[];
  /** Khu khách muốn nhưng không còn chỗ phù hợp, nên gợi ý ở khu khác. */
  missedZone: string | null;
}

/** "Ghế đôi" là hai chỗ liền kề, "Ghế đơn" là một chỗ (spec 07 §5). */
const DOUBLE = /\b(ghe|ban|cho) doi\b/;

/** Tên dài khớp trước: "cửa sổ bàn dài" không bị hiểu thành "bàn dài". */
const named = <T extends { name: string }>(rows: readonly T[], text: string): T | undefined =>
  [...rows]
    .sort((a, b) => b.name.length - a.name.length)
    .find(({ name }) => ` ${text} `.includes(` ${foldText(name)} `));
const wordsOf = (...texts: string[]) =>
  foldText(texts.join(' '))
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * Gợi ý chỗ cho một lượt giữ: đúng loại, đúng khu khách muốn, liền kề nhau, ít dư chỗ nhất. Trả null khi không còn chỗ phù
 * hợp. `taken`: chỗ đã giữ trong khung giờ đó. Chỗ đang tạm ngưng không được gợi ý.
 */
export function suggestSeats(
  { zones, seatTypes, seats }: Pick<FloorPlanData, 'zones' | 'seatTypes' | 'seats'>,
  taken: ReadonlySet<string>,
  { guestCount, seatRequest, note }: SeatWish,
): SeatSuggestion | null {
  const request = wordsOf(seatRequest);
  const double = DOUBLE.test(request);
  const wantedType = double ? undefined : named(seatTypes, request);
  const wantedZone = named(zones, wordsOf(seatRequest, note));
  const capacityOf = new Map(seatTypes.map(({ id, capacity }) => [id, capacity]));
  const capacity = (seat: SeatRow) => capacityOf.get(seat.seatTypeId) ?? 0;
  const free = seats.filter(
    (seat) =>
      seat.pauseReason === null && !taken.has(seat.id) && (!wantedType || seat.seatTypeId === wantedType.id),
  );
  const minSeats = double ? 2 : 1;

  const pick = (rows: SeatRow[]) => adjacent(rows, guestCount, minSeats, capacity) ?? scattered(rows);
  const scattered = (rows: SeatRow[]): SeatRow[] | null => {
    if (double) return null;
    // Không đủ chỗ liền nhau: lấy lần lượt trong cùng một khu.
    for (const { id } of zones) {
      const picked: SeatRow[] = [];
      let room = 0;
      for (const seat of rows.filter((row) => row.zoneId === id)) {
        picked.push(seat);
        room += capacity(seat);
        if (room >= guestCount) return picked;
      }
    }
    return null;
  };

  const inZone = wantedZone && pick(free.filter((seat) => seat.zoneId === wantedZone.id));
  const picked = inZone ?? pick(free);
  if (!picked) return null;
  return { seatIds: picked.map(({ id }) => id), missedZone: wantedZone && !inZone ? wantedZone.name : null };
}

/** Dãy chỗ liền kề đủ người, ít dư nhất. Bằng nhau thì lấy số chỗ nhỏ nhất. */
function adjacent(
  rows: SeatRow[],
  guestCount: number,
  minSeats: number,
  capacity: (seat: SeatRow) => number,
): SeatRow[] | null {
  const byId = new Map(rows.map((seat) => [seat.id, seat]));
  let best: { seats: SeatRow[]; spare: number } | null = null;
  for (const first of rows) {
    const run: SeatRow[] = [];
    let room = 0;
    // `run.includes`: các chỗ quanh bàn tròn có thể nối thành vòng.
    for (let seat: SeatRow | undefined = first; seat && !run.includes(seat);) {
      run.push(seat);
      room += capacity(seat);
      if (room >= guestCount && run.length >= minSeats) break;
      seat = seat.rightSeatId ? byId.get(seat.rightSeatId) : undefined;
    }
    if (room < guestCount || run.length < minSeats) continue;
    const spare = room - guestCount;
    if (!best || spare < best.spare) best = { seats: run, spare };
  }
  return best && best.seats;
}
