export function Tabs({ tabs = [], active, onChange, className = '' }) {
  return (
    <div className={`inline-flex max-w-full flex-wrap gap-1 rounded-xl bg-slate-100/80 p-1 ${className}`}>
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          aria-pressed={active === t.value}
          onClick={() => onChange(t.value)}
          className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${
            active === t.value ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-indigo-100' : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
          }`}
        >
          {t.icon && <span className="shrink-0" aria-hidden="true">{t.icon}</span>}
          <span>{t.label}</span>
          {t.count != null && (
            <span className={`rounded-full px-1.5 py-0.5 text-xs leading-none ${active === t.value ? 'bg-indigo-50 text-indigo-700' : 'bg-white/80 text-slate-500'}`}>
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
