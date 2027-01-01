/** Tên sản phẩm — web (tiêu đề, thanh trên) và email (người gửi, đầu thư). */
export const APP_NAME = 'Study Cafe';

/**
 * Chuẩn hóa chữ tiếng Việt để so khớp không phân biệt dấu / hoa thường: "Đà Nẵng" → "da nang".
 * Web: lọc ô chọn đã tải sẵn.
 */
export function foldText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLocaleLowerCase('vi')
    .trim();
}
