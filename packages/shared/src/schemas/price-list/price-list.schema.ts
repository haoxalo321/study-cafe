import { z } from 'zod';
import {
  PRICE_MAX,
  TICKET_DESCRIPTION_MAX,
  TICKET_DRINKS_MAX,
  TICKET_MINUTES_MAX,
  TICKET_MINUTES_MIN,
} from '../../constants/price-list.js';
import { type Versioned } from '../../constants/record-version.js';
import { validationText } from '../../i18n/message-ref.js';
import { nameSchema, requiredText } from '../common/primitives.js';

/** Tiền đồng, số nguyên (spec 03 BR-2). */
const priceSchema = z
  .int({
    error: ({ input }) => validationText(input === null || input === undefined ? 'required' : 'wholeNumber'),
  })
  .min(0)
  .max(PRICE_MAX, { error: validationText('priceMax') });

/** Mục ngừng bán chỉ người sửa được bảng giá mới nhận (BR-4). */
interface PriceListRow extends Versioned {
  id: string;
  name: string;
  price: number;
  stopped: boolean;
}

// Combo giờ

export interface TicketTypeItem extends PriceListRow {
  description: string | null;
  durationMinutes: number;
  drinkCount: number;
}

export const createTicketTypeSchema = z.object({
  name: nameSchema,
  description: requiredText(TICKET_DESCRIPTION_MAX).nullable(),
  price: priceSchema,
  durationMinutes: z.int().min(TICKET_MINUTES_MIN).max(TICKET_MINUTES_MAX),
  drinkCount: z.int().min(0).max(TICKET_DRINKS_MAX),
});
export type CreateTicketTypeInput = z.infer<typeof createTicketTypeSchema>;
export const updateTicketTypeSchema = createTicketTypeSchema.partial();
export type UpdateTicketTypeInput = z.infer<typeof updateTicketTypeSchema>;

// Đồ bán thêm

export type ExtraItemRow = PriceListRow;

export const createExtraItemSchema = z.object({ name: nameSchema, price: priceSchema });
export type CreateExtraItemInput = z.infer<typeof createExtraItemSchema>;
export const updateExtraItemSchema = createExtraItemSchema.partial();
export type UpdateExtraItemInput = z.infer<typeof updateExtraItemSchema>;
