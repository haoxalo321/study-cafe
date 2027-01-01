'use client';

import { useState } from 'react';

export interface RowSelection<T extends { id: string }> {
  /** Dòng đang chọn và vẫn xử lý được. */
  selected: T[];
  /** Số dòng chọn được trên trang này. */
  selectableCount: number;
  allOnPage: boolean;
  someOnPage: boolean;
  canSelect: (row: T) => boolean;
  has: (id: string) => boolean;
  toggle: (row: T) => void;
  /** Chọn hoặc bỏ chọn mọi dòng chọn được trên trang này. */
  togglePage: () => void;
  clear: () => void;
}

/**
 * Chọn nhiều dòng trong một danh sách. Đổi `scopeKey` (bộ lọc) thì bỏ hết lựa chọn, để không xử lý nhầm
 * dòng đã khuất. `acrossPages`: giữ lựa chọn khi sang trang khác; mặc định chỉ tính dòng đang thấy.
 */
export function useRowSelection<T extends { id: string }>({
  rows,
  canSelect,
  scopeKey = '',
  acrossPages = false,
}: {
  rows: readonly T[];
  canSelect: (row: T) => boolean;
  scopeKey?: string;
  acrossPages?: boolean;
}): RowSelection<T> {
  const [picked, setPicked] = useState<ReadonlyMap<string, T>>(new Map());
  const [scope, setScope] = useState(scopeKey);
  if (scope !== scopeKey) {
    setScope(scopeKey);
    setPicked(new Map());
  }

  const selectable = rows.filter(canSelect);
  const onPage = selectable.filter((r) => picked.has(r.id));
  // Dòng của trang khác giữ bản đã chọn; dòng trên trang này lấy dữ liệu mới nhất (đã xử lý xong thì tự bỏ chọn).
  const elsewhere = acrossPages ? [...picked.values()].filter((p) => !rows.some((r) => r.id === p.id)) : [];
  const selected = [...elsewhere, ...onPage];

  const set = (targets: T[], checked: boolean) =>
    setPicked((prev) => {
      const next = new Map(prev);
      targets.forEach((r) => (checked ? next.set(r.id, r) : next.delete(r.id)));
      return next;
    });
  const allOnPage = selectable.length > 0 && onPage.length === selectable.length;

  return {
    selected,
    selectableCount: selectable.length,
    allOnPage,
    someOnPage: onPage.length > 0 && !allOnPage,
    canSelect,
    has: (id) => selected.some((r) => r.id === id),
    toggle: (row) => set([row], !picked.has(row.id)),
    togglePage: () => set(selectable, !allOnPage),
    clear: () => setPicked(new Map()),
  };
}
