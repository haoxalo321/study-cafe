import pg from 'pg';

/**
 * Kết nối DB tự đóng khi một câu SQL không có trả lời sau `timeoutMs`. Giới hạn trong DB không cứu
 * được trường hợp DB treo hoặc mất mạng: lúc đó không còn ai ở phía DB để ngắt câu lệnh.
 *
 * KHÔNG dùng `query_timeout` có sẵn của `pg`: nó báo lỗi nhưng giữ kết nối, transaction đang dở không được đóng và kết nối
 * quay lại pool → câu ghi sau báo thành công mà dữ liệu mất.
 */
export function boundedClient(timeoutMs: number): typeof pg.Client {
  return class BoundedClient extends pg.Client {
    private overdue: NodeJS.Timeout | undefined;

    constructor(config?: string | pg.ClientConfig) {
      super(config);
      const settled = () => clearTimeout(this.overdue);
      // `drain`: mọi câu đã gửi đều có trả lời.
      this.on('drain', settled);
      this.on('end', settled);
    }

    // `pg` khai báo nhiều dạng tham số; ở đây chỉ chuyển tiếp nguyên vẹn.
    override query(...args: unknown[]): never {
      clearTimeout(this.overdue);
      // Còn câu đang chờ thì `end()` ngắt kết nối ngay: câu đó nhận lỗi, pool bỏ kết nối, DB tự hủy transaction.
      this.overdue = setTimeout(() => void this.end().catch(() => undefined), timeoutMs);
      return (super.query as (...forwarded: unknown[]) => unknown).apply(this, args) as never;
    }
  };
}
