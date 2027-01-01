import { z } from 'zod';
import {
  FLOOR_HEIGHT,
  FLOOR_WIDTH,
  FULL_TURN,
  PAUSE_REASON_MAX,
  SEAT_CAPACITY_MAX,
  SEAT_NUMBER_MAX,
} from '../../constants/floor-plan.js';
import type { Versioned } from '../../constants/record-version.js';
import { SEAT_SHAPES, type SeatShape } from '../../enums/seat-shape.enum.js';
import { validationText } from '../../i18n/message-ref.js';
import { nameSchema, requiredText, uuidSchema } from '../common/primitives.js';

export interface ZoneRow extends Versioned {
  id: string;
  name: string;
  /** Vị trí tên khu trên sơ đồ. */
  labelX: number;
  labelY: number;
}

export interface SeatTypeRow extends Versioned {
  id: string;
  name: string;
  capacity: number;
  shape: SeatShape;
}

export interface SeatRow extends Versioned {
  id: string;
  number: number;
  zoneId: string;
  seatTypeId: string;
  /** Chỗ liền kề bên phải, tính theo hướng người ngồi (spec 06 BR-9). */
  rightSeatId: string | null;
  x: number;
  y: number;
  /** Độ, 0 là bàn ở phía trên. */
  rotation: number;
  /** Trống = đang dùng được. */
  pauseReason: string | null;
}

export interface FloorPlanData {
  /** Theo số chỗ nhỏ nhất của khu. */
  zones: ZoneRow[];
  seatTypes: SeatTypeRow[];
  /** Theo số chỗ. */
  seats: SeatRow[];
  /** Chỉ người sửa được sơ đồ mới nhận: dùng lại được, và số của các chỗ này không cấp cho chỗ khác (BR-2). */
  retiredSeats: SeatRow[];
}

const xSchema = z.int().min(0).max(FLOOR_WIDTH);
const ySchema = z.int().min(0).max(FLOOR_HEIGHT);
/** Trống = chỗ mới, chưa có trong database. */
const seenVersion = z.string().max(40);

const seatDraftSchema = z.object({
  /** Chỗ mới: web tự tạo mã để chỗ khác trỏ đến được trong cùng lần lưu. */
  id: uuidSchema,
  version: seenVersion.nullable(),
  number: z
    .int({ error: validationText('wholeNumber') })
    .min(1)
    .max(SEAT_NUMBER_MAX),
  zoneId: uuidSchema,
  seatTypeId: uuidSchema,
  rightSeatId: uuidSchema.nullable(),
  x: xSchema,
  y: ySchema,
  rotation: z
    .int()
    .min(0)
    .max(FULL_TURN - 1),
});
export type SeatDraft = z.infer<typeof seatDraftSchema>;

/** Cả lần chỉnh sơ đồ. Chỉ gửi những gì đã đổi. */
export const saveFloorPlanSchema = z.object({
  /** Chỗ mới, chỗ đã sửa và chỗ ngưng dùng được dùng lại. */
  seats: z.array(seatDraftSchema).max(SEAT_NUMBER_MAX),
  retired: z.array(z.object({ id: uuidSchema, version: seenVersion })).max(SEAT_NUMBER_MAX),
  labels: z
    .array(z.object({ id: uuidSchema, version: seenVersion, labelX: xSchema, labelY: ySchema }))
    .max(SEAT_NUMBER_MAX),
});
export type SaveFloorPlanInput = z.infer<typeof saveFloorPlanSchema>;

export const zoneSchema = z.object({ name: nameSchema });
export type ZoneInput = z.infer<typeof zoneSchema>;

export const seatTypeSchema = z.object({
  name: nameSchema,
  capacity: z.int().min(1).max(SEAT_CAPACITY_MAX),
  shape: z.enum(SEAT_SHAPES),
});
export type SeatTypeInput = z.infer<typeof seatTypeSchema>;

export const pauseSeatSchema = z.object({ reason: requiredText(PAUSE_REASON_MAX) });
export type PauseSeatInput = z.infer<typeof pauseSeatSchema>;
