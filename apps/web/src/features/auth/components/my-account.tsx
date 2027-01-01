'use client';

import { useTranslations } from 'next-intl';
import { SectionCard } from '@/components/common/detail';
import { InfoList, InfoRow } from '@/components/common/info-list';
import { useCurrentUser } from '@/lib/auth/current-user-context';
import { ChangePasswordForm } from './change-password-form';

/** Tài khoản của người đang đăng nhập: thông tin chỉ xem, tự đổi mật khẩu. */
export function MyAccount() {
  const t = useTranslations('auth');
  const label = useTranslations('label');
  const { fullName, email, role } = useCurrentUser();
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <SectionCard title={t('account.info')}>
        <InfoList>
          <InfoRow label={t('account.fullName')}>{fullName}</InfoRow>
          <InfoRow label={t('field.email')}>{email}</InfoRow>
          <InfoRow label={t('account.role')}>{label(`role.${role}`)}</InfoRow>
        </InfoList>
      </SectionCard>
      <SectionCard title={t('changePassword.title')} help={t('changePassword.help')}>
        <ChangePasswordForm email={email} />
      </SectionCard>
    </div>
  );
}
