export const TICKET_TYPE_REPOSITORY = Symbol('TICKET_TYPE_REPOSITORY');
export const EXTRA_ITEM_REPOSITORY = Symbol('EXTRA_ITEM_REPOSITORY');

/** Một danh sách của bảng giá. Trùng tên → `PriceNameTakenError`. */
export interface PriceListRepositoryPort<TInput> {
  exists(id: string): Promise<boolean>;
  add(input: TInput): Promise<void>;
  update(id: string, patch: Partial<TInput>): Promise<void>;
  /** Đã ngừng bán thì giữ nguyên lúc ngừng bán trước đó. */
  stopSelling(id: string, at: Date): Promise<void>;
  resumeSelling(id: string): Promise<void>;
}
