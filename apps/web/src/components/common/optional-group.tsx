import type { ReactNode } from 'react';
import { OptionalMark } from '@/components/common/optional-mark';
import { FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field';

/** Nhóm các ô đều bỏ trống được trong hộp thoại: ghi "Không bắt buộc" một lần ở tên nhóm. Trên trang thì dùng `<SectionCard optional>`. */
export function OptionalGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <FieldSet className="border-t pt-5">
      <FieldLegend variant="label" className="float-left mb-0 w-full">
        {title}
        <OptionalMark />
      </FieldLegend>
      <FieldGroup>{children}</FieldGroup>
    </FieldSet>
  );
}
