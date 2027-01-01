export const CLOCK = Symbol('CLOCK');

/** Nguồn thời gian — domain/application không gọi `new Date()` trực tiếp để test được. */
export interface ClockPort {
  now(): Date;
}
