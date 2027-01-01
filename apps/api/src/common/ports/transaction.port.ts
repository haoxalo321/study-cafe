export const TRANSACTION = Symbol('TRANSACTION');

/** Chạy `fn` trong 1 transaction. Repository bên trong tự dùng transaction hiện hành. */
export interface TransactionPort {
  run<T>(fn: () => Promise<T>): Promise<T>;
}
