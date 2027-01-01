import { HomeView } from '@/features/home';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default function HomePage() {
  return (
    <MessagesProvider namespaces={['home']} labels={['role']}>
      <HomeView />
    </MessagesProvider>
  );
}
