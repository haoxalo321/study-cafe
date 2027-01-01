import { Bookings } from '@/features/bookings';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default function BookingsPage() {
  return (
    <MessagesProvider namespaces={['bookings', 'floor-plan']} labels={['bookingStatus']}>
      <Bookings />
    </MessagesProvider>
  );
}
