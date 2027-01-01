import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import type { ReactNode } from 'react';
import type { Messages, Namespace } from './messages';

const ALWAYS = ['app', 'common', 'nav', 'validation'] as const satisfies readonly Namespace[];

/**
 * Câu gửi xuống trình duyệt cho các client component bên trong. Chỉ khai báo nhóm mà khu vực đó dùng:
 * chúng nằm trong HTML của mọi trang. Nhãn enum khai báo tới từng nhóm con (`labels`) vì cả tệp nhãn rất lớn.
 * Provider bên trong thay hẳn provider bên ngoài, nên các nhóm `ALWAYS` luôn đi kèm.
 */
export async function MessagesProvider({
  namespaces = [],
  labels = [],
  children,
}: {
  namespaces?: Exclude<Namespace, (typeof ALWAYS)[number] | 'label'>[];
  labels?: (keyof Messages['label'])[];
  children: ReactNode;
}) {
  const all: Messages = await getMessages();
  const messages: Record<string, unknown> = {};
  for (const name of [...ALWAYS, ...namespaces]) messages[name] = all[name];
  if (labels.length > 0) messages.label = Object.fromEntries(labels.map((name) => [name, all.label[name]]));
  return <NextIntlClientProvider messages={messages as Partial<Messages>}>{children}</NextIntlClientProvider>;
}
