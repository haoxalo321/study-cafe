export const SEAT_USAGE = Symbol('SEAT_USAGE');

/** Lượt giữ của chỗ ngồi. Gọi trong transaction, sau khi đã khóa chỗ. */
export interface SeatUsagePort {
  /** Chỗ có số nhỏ nhất còn lượt giữ chưa kết thúc, kèm số lượt. Không có chỗ nào thì trả null. */
  firstInUse(seatIds: string[], now: Date): Promise<{ number: number; count: number } | null>;
}
