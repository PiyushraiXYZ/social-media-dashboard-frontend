import { Button } from '../../../components/ui/Button/Button.jsx';

export function ApprovalActions({ onApprove, onReturn, platforms = [], disabled = false, loading = false }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">Ready to approve this version?</p>
      {platforms.length > 0 && <p className="text-xs text-slate-500">Selected platforms: {platforms.flat(Infinity).join(', ')}</p>}
      <div className="flex flex-col gap-2">
        <Button loading={loading} disabled={disabled} onClick={onApprove}>Approve post</Button>
        <Button disabled={disabled} variant="ghost" onClick={onReturn}>Return to editor</Button>
      </div>
    </div>
  );
}
