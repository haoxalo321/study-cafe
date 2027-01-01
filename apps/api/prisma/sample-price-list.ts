import type { Prisma } from '../src/generated/prisma/client.js';

const FOUR_HOURS = 240;
const TICKET_TYPES = [
  { name: 'Combo 1', price: 25_000, description: 'Nescafé, Trà Cozy, các loại trà khác' },
  { name: 'Combo 2', price: 30_000, description: 'Cà phê Cộng, sữa milo, trà sữa' },
];
const EXTRA_ITEMS: [name: string, price: number][] = [
  ['Bento', 10_000],
  ['Xúc xích', 10_000],
  ['Bánh cua', 15_000],
  ['Nui sấy', 15_000],
  ['Bánh que', 15_000],
  ['Red bull', 20_000],
  ['Mì ly', 20_000],
  ['Bánh gấu', 25_000],
  ['Combo mì + xúc xích', 25_000],
];

/** Bảng giá mẫu chép từ ảnh menu (spec 03 §7). Đã có dữ liệu thì giữ nguyên, trả `false`. */
export async function seedPriceList(db: Prisma.TransactionClient): Promise<boolean> {
  if ((await db.ticketType.count()) + (await db.extraItem.count()) > 0) return false;
  await db.ticketType.createMany({
    data: TICKET_TYPES.map((combo) => ({ ...combo, durationMinutes: FOUR_HOURS, drinkCount: 1 })),
  });
  await db.extraItem.createMany({ data: EXTRA_ITEMS.map(([name, price]) => ({ name, price })) });
  return true;
}
