/** Hình vẽ của một loại chỗ trên sơ đồ (spec 06). */
export const SeatShape = {
  CHAIR: 'CHAIR',
  STOOL: 'STOOL',
  /** Bàn thấp, ngồi bệt trên đệm. */
  FLOOR_TABLE: 'FLOOR_TABLE',
} as const;
export type SeatShape = (typeof SeatShape)[keyof typeof SeatShape];
export const SEAT_SHAPES = Object.values(SeatShape);
