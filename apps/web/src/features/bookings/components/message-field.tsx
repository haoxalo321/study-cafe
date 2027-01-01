'use client';

import {
  changedPart,
  type MessageFix,
  MessageProblem,
  readBookingMessage,
  type ReadMessageResult,
  suggestMessageFixes,
} from '@cafe/shared';
import { Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useRef } from 'react';
import { Notice } from '@/components/common/notice';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { copyText } from '@/lib/clipboard';
import { useDebounced } from '@/lib/hooks/use-debounced';

/** Ngừng gõ chừng này mới báo chưa đúng mẫu: đang gõ dở thì chưa phải là sai. */
const TYPING_MS = 1_000;

/** Ô dán tin xác nhận. Đọc ngay khi nội dung thay đổi, kết quả hiển thị bên dưới (spec 07 BR-15). */
export function MessageField({
  today,
  value,
  onChange,
  result,
  ticketMissing,
  sample,
}: {
  today: string;
  value: string;
  onChange: (text: string, result: ReadMessageResult | undefined) => void;
  result: ReadMessageResult | undefined;
  /** Combo trong tin không có ở bảng giá. */
  ticketMissing: boolean;
  /** Tin đúng mẫu, hiển thị khi ô còn trống và khi nội dung chưa đúng mẫu. */
  sample: string;
}) {
  const t = useTranslations('bookings');
  const id = useId();
  const input = useRef<HTMLTextAreaElement>(null);
  const change = (text: string) => onChange(text, text.trim() ? readBookingMessage(text, today) : undefined);
  const hasPaused = useDebounced(value, TYPING_MS).trim() !== '';
  return (
    <div className="space-y-3">
      <Field>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLabel htmlFor={id}>{t('message.label')}</FieldLabel>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="max-md:h-10"
            onClick={() => void copyText(sample, t('done.sampleCopied'))}
          >
            <Copy aria-hidden />
            {t('message.copySample')}
          </Button>
        </div>
        <Textarea
          ref={input}
          id={id}
          // Mở ra là dán được ngay.
          autoFocus
          value={value}
          placeholder={t('message.example', { sample })}
          className="max-h-72 min-h-56"
          onChange={(event) => change(event.target.value)}
        />
      </Field>
      {result && (!result.problem || hasPaused) && (
        <ReadingResult
          result={result}
          ticketMissing={ticketMissing}
          sample={sample}
          fixes={result.missing.length > 0 ? suggestMessageFixes(value, today) : []}
          onFix={(fix) => {
            change(fix.message);
            input.current?.focus();
          }}
        />
      )}
    </div>
  );
}

function ReadingResult({
  result,
  ticketMissing,
  sample,
  fixes,
  onFix,
}: {
  result: ReadMessageResult;
  ticketMissing: boolean;
  sample: string;
  fixes: MessageFix[];
  onFix: (fix: MessageFix) => void;
}) {
  const t = useTranslations('bookings');
  if (result.problem === MessageProblem.MORE_THAN_ONE)
    return <Notice alert>{t('message.moreThanOne')}</Notice>;
  if (result.problem)
    return (
      <Notice alert>
        <p>{t('message.notABooking')}</p>
        <p className="bg-card mt-2 rounded-md border p-3 whitespace-pre-line">{sample}</p>
      </Notice>
    );
  const missing = [
    ...result.missing.map(({ field }) => t(`field.${field}`)),
    ...(ticketMissing ? [t('field.ticketName')] : []),
  ];
  // Mỗi dòng chỉ nêu một lần: một dòng ngày có thể thiếu cả giờ bắt đầu và giờ kết thúc.
  const unclear = new Set([...result.missing.flatMap(({ line }) => line ?? []), ...result.unread]);
  // Dòng đã có gợi ý thì không nêu lại.
  const lines = [...unclear].filter((line) => !fixes.some((fix) => fix.line === line));
  if (missing.length === 0 && lines.length === 0)
    return (
      <p role="status" className="text-success text-sm">
        {t('message.complete')}
      </p>
    );
  return (
    <Notice>
      {missing.length > 0 && (
        <p>{t('message.missing', { fields: missing.join(', ').toLocaleLowerCase() })}</p>
      )}
      {fixes.map((fix) => (
        <SuggestedFix key={fix.line} fix={fix} onApply={() => onFix(fix)} />
      ))}
      {lines.length > 0 && (
        <>
          <p className={missing.length > 0 ? 'mt-2' : undefined}>{t('message.unread')}</p>
          <ul className="text-muted-foreground list-disc pl-5">
            {lines.map((line) => (
              <li key={line} className="wrap-anywhere">
                {line}
              </li>
            ))}
          </ul>
        </>
      )}
    </Notice>
  );
}

function SuggestedFix({ fix, onApply }: { fix: MessageFix; onApply: () => void }) {
  const t = useTranslations('bookings');
  const [before, changed, after] = changedPart(fix);
  return (
    <div className="bg-card mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-md border p-3">
      <div className="min-w-0">
        <p className="text-muted-foreground">{t('message.suggestion')}</p>
        <p className="wrap-anywhere">
          {before} <strong className="text-primary">{changed}</strong> {after}
        </p>
      </div>
      <Button type="button" size="sm" className="max-md:h-10" onClick={onApply}>
        {t('message.applyFix')}
      </Button>
    </div>
  );
}
