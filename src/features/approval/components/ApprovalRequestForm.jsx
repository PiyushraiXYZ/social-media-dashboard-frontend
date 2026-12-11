import { useState } from 'react';
import { Input } from '../../../components/ui/Input/Input.jsx';
import { Button } from '../../../components/ui/Button/Button.jsx';
import { Alert } from '../../../components/ui/Alert/Alert.jsx';
import { useRequestApprovalMutation } from '../api.js';

export function ApprovalRequestForm({ postId }) {
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [requestApproval, { isLoading }] = useRequestApprovalMutation();

  const submit = async () => {
    setFeedback(null);
    try {
      await requestApproval({ post_id: postId, email, note }).unwrap();
      setFeedback({ tone: 'success', message: 'Approval request sent.' });
    } catch (error) {
      setFeedback({ tone: 'danger', message: error?.data?.detail || error?.error || 'Could not send approval request.' });
    }
  };

  return (
    <div className="space-y-4">
      {feedback && <Alert tone={feedback.tone}>{feedback.message}</Alert>}
      <Input label="Confirmation email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <div className="space-y-1">
        <label className="text-sm font-medium text-slate-700">Review note — optional</label>
        <textarea className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <Alert tone="info" title="Approval window">
        A waiting post can expire if its approval window is exceeded.
      </Alert>
      <div className="flex gap-2">
        <Button loading={isLoading} disabled={isLoading || !postId || !email.trim()} onClick={submit}>{isLoading ? 'Sending…' : 'Request confirmation'}</Button>
      </div>
    </div>
  );
}
