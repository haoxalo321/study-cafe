import { PriceList } from '@/features/price-list';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default function PriceListPage() {
  return (
    <MessagesProvider namespaces={['price-list']}>
      <PriceList />
    </MessagesProvider>
  );
}
