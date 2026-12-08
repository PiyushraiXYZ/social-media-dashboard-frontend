export function Card({ title, subtitle, actions, children, className = '', onClick, ariaLabel }) {
  const Container = onClick ? 'button' : 'section';
  return (
    <Container
      {...(onClick ? { type: 'button', onClick, 'aria-label': ariaLabel } : {})}
      className={`card ${onClick ? 'w-full text-left transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300' : ''} ${className}`}
    >
      {(title || actions) && (
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            {title && <h3 className="text-base font-semibold text-slate-900">{title}</h3>}
            {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className="p-5">{children}</div>
    </Container>
  );
}
