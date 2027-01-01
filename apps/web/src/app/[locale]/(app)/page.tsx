import { Home } from '@/features/home';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default function HomePage() {
  return (
    <MessagesProvider namespaces={['bookings', 'home']} labels={['bookingStatus', 'role']}>
      <Home />
    </MessagesProvider>
  );
}
