import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { PageHeader } from '../../../components/layout/PageHeader/PageHeader.jsx';
import { Card } from '../../../components/ui/Card/Card.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { Skeleton } from '../../../components/ui/Skeleton/Skeleton.jsx';
import { useGetPostQuery, useSubmitPostForApprovalMutation } from '../../posts/api.js';
import { PATHS } from '../../../routes/routePaths.js';
import { parseServerDate } from '../../../utils/date.js';

function defaultScheduleValue() {
  const value = new Date(Date.now() + 60 * 60 * 1000);
  value.setMinutes(value.getMinutes() - value.getTimezoneOffset());
  return value.toISOString().slice(0, 16);
}

function minScheduleValue() {
  const value = new Date();
  value.setSeconds(0, 0);
  value.setMinutes(value.getMinutes() + 1);
  value.setMinutes(value.getMinutes() - value.getTimezoneOffset());
  return value.toISOString().slice(0, 16);
}

function toLocalDateTimeValue(value) {
  if (!value) return '';
  const date = parseServerDate(value);
  if (Number.isNaN(date.getTime())) return '';
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export function ScheduleDateTimePage() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const currentUser = useSelector((state) => state.auth?.user);
  const [scheduledAt, setScheduledAt] = useState(defaultScheduleValue);
  const [errorMessage, setErrorMessage] = useState('');
  const { data, isLoading, isError, error } = useGetPostQuery(postId, { skip: !postId });
  const [submitPost, { isLoading: isSubmitting }] = useSubmitPostForApprovalMutation();
  const post = data?.post || data?.data || data;
  const postOwnerId = post?.user_id ?? post?.owner_id ?? post?.author_id;
  const postCreatorRole = String(post?.creator_role || post?.creator?.role || post?.created_by?.role || '').toLowerCase();
  const isAdminCreator = postCreatorRole
    ? postCreatorRole === 'admin'
    : String(currentUser?.role || '').toLowerCase() === 'admin'
      && postOwnerId != null
      && String(postOwnerId) === String(currentUser?.id);
  const scheduledDate = useMemo(() => new Date(scheduledAt), [scheduledAt]);
  const isSavingSchedule = isSubmitting;

  useEffect(() => {
    const existingSchedule = toLocalDateTimeValue(post?.scheduled_at);
    if (existingSchedule) setScheduledAt(existingSchedule);
  }, [post?.scheduled_at]);

  const confirmSchedule = async () => {
    setErrorMessage('');
    if (!scheduledAt || Number.isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
      setErrorMessage('Choose a future date and time.');
      return;
    }
    try {
      const schedulePayload = {
        id: postId,
        scheduled_at: scheduledDate.toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      };
      await submitPost(schedulePayload).unwrap();
      navigate(PATHS.scheduleConfirm(postId), {
        state: { scheduledAt: scheduledDate.toISOString(), awaitingAdminApproval: true },
      });
    } catch (submitError) {
      setErrorMessage(submitError?.data?.detail || submitError?.error || 'Could not schedule this post.');
    }
  };

  if (isLoading) return <><PageHeader title="Loading post…" /><Card><Skeleton rows={4} /></Card></>;
  if (isError) return <Alert tone="danger" title="Could not load post">{error?.data?.detail || error?.error || 'Network error'}</Alert>;
  if (!post) return <Alert tone="warning" title="Post not found">No post was returned for ID {postId}.</Alert>;

  return <>
    <PageHeader
      eyebrow="Scheduling · Date and time"
      title="Schedule this post."
      subtitle={`Post #${post.id || postId} · Choose a future publication time.${isAdminCreator ? '' : ' An admin must approve it first.'}`}
    />
    <Card title="Schedule publication" className="mt-4">
      {errorMessage && <div className="mb-4"><Alert tone="danger" title="Could not schedule post">{errorMessage}</Alert></div>}
      <label className="block max-w-sm space-y-2 text-sm font-medium text-slate-700">
        Publication date and time
        <input
          className="input"
          type="datetime-local"
          value={scheduledAt}
          min={minScheduleValue()}
          onChange={(event) => setScheduledAt(event.target.value)}
        />
      </label>
      <p className="mt-3 text-sm text-slate-500">Time is shown in your device timezone ({Intl.DateTimeFormat().resolvedOptions().timeZone || 'local time'}).</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" disabled={isSavingSchedule} onClick={() => navigate(PATHS.postEditor(postId))}>Cancel</Button>
        <Button loading={isSavingSchedule} disabled={isSavingSchedule} onClick={confirmSchedule}>{isSavingSchedule ? (isAdminCreator ? 'Scheduling…' : 'Submitting…') : (isAdminCreator ? 'Schedule post' : 'Submit for admin approval')}</Button>
      </div>
    </Card>
  </>;
}
