import { useState } from 'react';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { NotificationFilters } from '../components/NotificationFilters.jsx';
import { NotificationList } from '../components/NotificationList.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { useReadAllNotificationsMutation } from '../api.js';

export function NotificationsPage() {
  const [filter, setFilter] = useState('all');
  const [readAllNotifications, { isLoading, error }] = useReadAllNotificationsMutation();
  return (
    <>
      <PageHeader
        eyebrow="07 / Workspace feedback · Notifications"
        title="The updates that move work forward."
        subtitle="Approval, account, and publishing notices."
        actions={<Button variant="ghost" loading={isLoading} disabled={isLoading} onClick={() => readAllNotifications()}>{isLoading ? 'Marking…' : 'Mark all as read'}</Button>}
      />
      {error && <div className="mb-4"><Alert tone="danger" title="Could not mark notifications as read">{error?.data?.detail || error?.error || 'Request failed'}</Alert></div>}
      <Card>
        <NotificationFilters value={filter} onChange={setFilter} />
        <div className="mt-4"><NotificationList filter={filter} /></div>
      </Card>
    </>
  );
}
