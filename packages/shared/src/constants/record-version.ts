/** Header web gửi khi sửa: phiên bản bản ghi người dùng đang nhìn thấy. */
export const RECORD_VERSION_HEADER = 'x-record-version';

/** Bản ghi nhiều người cùng sửa được. `version` đổi sau mỗi lần ghi; web gửi lại nguyên giá trị khi lưu. */
export interface Versioned {
  version: string;
}
