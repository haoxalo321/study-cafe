/** Máy chủ đang quá tải, chưa làm việc này được → 503 "đang bận, thử lại". Không phải lỗi nghiệp vụ, không phải lỗi lập trình. */
export class ServiceBusyError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}
