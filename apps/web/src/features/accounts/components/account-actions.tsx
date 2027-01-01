'use client';

import { type AccountListItem, AccountStatus } from '@cafe/shared';
import { Lock, LockOpen, Mail, Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ConfirmAction } from '@/components/common/confirm-action';
import { RowActionsMenu } from '@/components/common/row-actions';
import { useCurrentUser } from '@/lib/auth/current-user-context';
import { useMenuDialog } from '@/lib/hooks/use-menu-dialog';
import { useToastMutation } from '@/lib/hooks/use-toast-mutation';
import { accountKeys, accountsApi } from '../api/accounts.api';
import { EditAccountDialog } from './edit-account-dialog';

const AccountDialog = { EDIT: 'edit', LOCK: 'lock' } as const;
type AccountDialog = (typeof AccountDialog)[keyof typeof AccountDialog];

/** Thao tác với một tài khoản. Ẩn việc không làm được; API vẫn chặn. */
export function AccountActions({ account }: { account: AccountListItem }) {
  const t = useTranslations('accounts');
  const viewer = useCurrentUser();
  const { openDialog, dialogProps } = useMenuDialog<AccountDialog>();
  const invalidate = [accountKeys.all];
  const isSelf = viewer.id === account.id;
  const locked = account.status === AccountStatus.LOCKED;

  const toggleLock = useToastMutation({
    mutationFn: () => (locked ? accountsApi.unlock(account.id) : accountsApi.lock(account.id)),
    successMessage: t(locked ? 'done.unlocked' : 'done.locked'),
    invalidate,
  });
  const resend = useToastMutation<void, Awaited<ReturnType<typeof accountsApi.resendInvitation>>>({
    mutationFn: () => accountsApi.resendInvitation(account.id),
    invalidate,
    onSuccess: ({ invitationSent }) =>
      invitationSent ? toast.success(t('done.resent')) : toast.error(t('done.resendFailed')),
  });

  return (
    <>
      <RowActionsMenu
        label={t('action.menu', { name: account.fullName })}
        actions={[
          { label: t('action.edit'), icon: Pencil, onSelect: () => openDialog(AccountDialog.EDIT) },
          account.status === AccountStatus.INVITED && {
            label: t('action.resend'),
            icon: Mail,
            onSelect: () => resend.mutate(),
          },
          !isSelf && {
            label: t(locked ? 'action.unlock' : 'action.lock'),
            icon: locked ? LockOpen : Lock,
            onSelect: () => openDialog(AccountDialog.LOCK),
            confirms: true,
            destructive: !locked,
          },
        ]}
      />
      <EditAccountDialog account={account} isSelf={isSelf} {...dialogProps(AccountDialog.EDIT)} />
      <ConfirmAction
        title={t(locked ? 'unlock.title' : 'lock.title', { name: account.fullName })}
        description={locked ? undefined : t('lock.description')}
        confirmLabel={t(locked ? 'action.unlock' : 'action.lock')}
        destructive={!locked}
        onConfirm={() => toggleLock.mutateAsync()}
        {...dialogProps(AccountDialog.LOCK)}
      />
    </>
  );
}
