'use client';

import { Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { copyText } from '@/lib/clipboard';

/** Mã để tra cứu, nhấn là sao chép. */
export function CopyCode({ value, label, copied }: { value: string; label: string; copied: string }) {
  return (
    <Button
      variant="outline"
      size="xs"
      className="font-mono text-xs"
      title={label}
      aria-label={label}
      onClick={() => copyText(value, copied)}
    >
      {value}
      <Copy aria-hidden />
    </Button>
  );
}
