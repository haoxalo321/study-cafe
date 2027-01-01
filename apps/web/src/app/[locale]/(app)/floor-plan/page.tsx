import { FloorPlan } from '@/features/floor-plan';
import { MessagesProvider } from '@/lib/i18n/messages-provider';

export default function FloorPlanPage() {
  return (
    <MessagesProvider namespaces={['floor-plan']} labels={['seatShape']}>
      <FloorPlan />
    </MessagesProvider>
  );
}
