import { NotificationList } from '@/components/NotificationList';
import { Guarded, PageTitle } from '@/components/ui';
import { loadNotifications, loadUnreadCount } from '@/lib/session/portal-data';

export const metadata = { title: 'Thông báo - Cổng hãng phim' };

async function Notifications({ page }: { page: number }) {
  const [notifications, { unread }] = await Promise.all([loadNotifications(page), loadUnreadCount()]);
  return (
    <>
      <PageTitle title="Thông báo" description="Hợp đồng, dự án và bản phim AI Cinema gửi cho Hãng phim, mới nhất trước." />
      <NotificationList notifications={notifications} unread={unread} />
    </>
  );
}

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.floor(Number((await searchParams).page ?? 1));
  return <Guarded load={() => Notifications({ page: Number.isFinite(page) && page > 1 ? page : 1 })} />;
}
