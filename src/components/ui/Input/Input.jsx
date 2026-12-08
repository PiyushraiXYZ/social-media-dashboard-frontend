import { forwardRef, useId } from 'react';

export const Input = forwardRef(function Input({ label, error, className = '', ...rest }, ref) {
  const generatedId = useId();
  const inputId = rest.id || generatedId;
  return (
    <div className="space-y-1">
      {label && <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">{label}</label>}
      <input id={inputId} ref={ref} className={`input ${className}`} {...rest} />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
});
