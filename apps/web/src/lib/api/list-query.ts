/** Chỉ cần `meta.total` (thẻ số liệu) → lấy 1 bản ghi. */
export const COUNT_ONLY_QUERY = { page: 1, search: '', pageSize: 1 } as const;

/** Số dòng mỗi trang của bảng con trong trang chi tiết. */
export const SECTION_PAGE_SIZE = 5;

/** Số dòng mỗi trang của bảng chiếm phần chính của trang: thống kê, báo cáo. */
export const REPORT_PAGE_SIZE = 10;

/** Bộ lọc gửi cho lượt đếm: bỏ trang, tìm kiếm, sắp xếp và chính bộ lọc `K` đang được đếm. */
export type CountParams<P, K extends keyof P> = Omit<P, 'page' | 'pageSize' | 'search' | 'sort' | K>;
