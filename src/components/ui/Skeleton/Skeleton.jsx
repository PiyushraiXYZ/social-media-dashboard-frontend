import { Spinner } from '../Spinner/Spinner.jsx';

export function Skeleton({ className = '', rows = 1 }) {
  return (
    <div role="status" aria-label="Loading content" aria-busy="true" className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-slate-400"><Spinner size={12} /><span>Loading</span></div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} aria-hidden="true" className={`animate-pulse rounded-md bg-slate-200 ${className || 'h-4 w-full'}`} />
      ))}
    </div>
  );
}
