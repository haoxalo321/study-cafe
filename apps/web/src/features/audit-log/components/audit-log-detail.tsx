'use client';

import { AuditAction, type AuditChange, type AuditLogItem } from '@cafe/shared';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { CopyCode } from '@/components/common/copy-code';
import { DetailLayout, DetailState, SectionCard } from '@/components/common/detail';
import { HelpTip } from '@/components/common/help-tip';
import { InfoList, InfoRow } from '@/components/common/info-list';
import { MoreLink } from '@/components/common/more-link';
import { PageHeader } from '@/components/common/page-header';
import { ROUTES } from '@/config/routes';
import { useFormat } from '@/lib/i18n/use-format';
import { withQuery } from '@/lib/api/http-client';
import { auditLogApi, auditLogKeys } from '../api/audit-log.api';
import { useAuditText } from '../hooks/use-audit-text';
import { AuditActor } from './audit-actor';
import { AuditActionBadge } from './audit-action-badge';

/** Một lần thay đổi: giá trị trước và sau của từng mục (spec 04). */
export function AuditLogDetail({ id }: { id: string }) {
  const { formatDateTime } = useFormat();
  const t = useTranslations('audit-log');
  const { recordName } = useAuditText();
  const {
    data: item,
    isLoading,
    error,
  } = useQuery({
    queryKey: auditLogKeys.detail(id),
    queryFn: () => auditLogApi.detail(id),
  });
  const back = { href: ROUTES.AUDIT_LOG, label: t('title') };
  if (!item) return <DetailState isLoading={isLoading} error={error} back={back} />;
  const { actor, requestId, recordId } = item;

  return (
    <>
      <PageHeader back={back} title={recordName(item)} badge={<AuditActionBadge action={item.action} />} />
      <DetailLayout
        main={
          <SectionCard title={t(`detail.title.${item.action}`)} flush={item.changes.length > 0}>
            {item.changes.length > 0 ? <Changes item={item} /> : t('detail.empty')}
          </SectionCard>
        }
        aside={
          <SectionCard title={t('detail.info')}>
            <InfoList>
              <InfoRow label={t('column.at')}>{formatDateTime(item.at)}</InfoRow>
              <InfoRow label={t('filter.entity')}>{t(`entity.${item.entity}`)}</InfoRow>
              <InfoRow label={t('column.actor')}>
                <AuditActor actor={actor} />
              </InfoRow>
              <InfoRow label={t('detail.requestId')} optional>
                {requestId && (
                  <CopyCode
                    value={requestId}
                    label={t('detail.copy', { id: requestId })}
                    copied={t('detail.copied')}
                  />
                )}
              </InfoRow>
            </InfoList>
            <div className="mt-5 border-t pt-4">
              <MoreLink href={withQuery(ROUTES.AUDIT_LOG, { recordId })}>{t('detail.history')}</MoreLink>
            </div>
          </SectionCard>
        }
      />
    </>
  );
}

function Changes({ item }: { item: AuditLogItem }) {
  const { fieldName } = useAuditText();
  return (
    <dl className="divide-y text-sm">
      {item.changes.map((change) => (
        <div key={change.field} className="grid gap-x-6 gap-y-1 px-5 py-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
          <dt className="text-muted-foreground">{fieldName(change.field)}</dt>
          <dd className="wrap-anywhere">
            <ChangeValue item={item} change={change} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ChangeValue({ item: { entity, action }, change }: { item: AuditLogItem; change: AuditChange }) {
  const t = useTranslations('audit-log.detail');
  const { valueText } = useAuditText();
  if (change.hidden)
    return (
      <span className="text-muted-foreground inline-flex items-center gap-1.5">
        {t('hidden')}
        <HelpTip label={t('hiddenHelp')}>{t('hiddenHelp')}</HelpTip>
      </span>
    );
  const from = valueText(entity, change.field, change.from);
  if (action === AuditAction.DELETED) return from;
  if (action === AuditAction.CREATED) return valueText(entity, change.field, change.to);
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="sr-only">{t('before')}</span>
      <span className="text-muted-foreground">{from}</span>
      <ArrowRight className="text-muted-foreground size-3.5 shrink-0" aria-hidden />
      <span className="sr-only">{t('after')}</span>
      <span className="font-medium">{valueText(entity, change.field, change.to)}</span>
    </span>
  );
}
