/** Số ở đầu trang danh sách: tổng + số của từng giá trị 1 bộ lọc, giá trị không có bản ghi = 0. */
export interface ListCounts<K extends string> {
  total: number;
  by: Record<K, number>;
}

/** Field phân trang + tìm kiếm mà lượt đếm không nhận — dùng với `.omit()` của schema danh sách. */
export const COUNT_OMIT = { page: true, pageSize: true, search: true } as const;
