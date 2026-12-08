export function Table({ columns = [], rows = [], empty = 'No records', tableClassName = 'min-w-full', selectedRowId = null, compact = false }) {
  if (!rows.length) return <div className="p-6 text-sm text-slate-500">{empty}</div>;
  return (
    <div className="min-w-0 overflow-x-auto">
      <table className={`${tableClassName} text-sm`}>
        <thead>
          <tr className="bg-slate-50 text-left text-xs font-medium uppercase text-slate-500">
            {columns.map((c) => <th key={c.key} style={{ ...(c.width ? { width: c.width } : {}), ...(c.minWidth ? { minWidth: c.minWidth } : {}) }} className={`px-4 ${compact ? 'py-2.5' : 'py-3'}`}>{c.title}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, i) => (
            <tr key={row.id || i} className={`transition-colors ${selectedRowId === row.id ? 'bg-sky-50' : 'hover:bg-sky-50'}`}>
              {columns.map((c) => (
                <td key={c.key} style={{ ...(c.width ? { width: c.width } : {}), ...(c.minWidth ? { minWidth: c.minWidth } : {}) }} className={`px-4 ${compact ? 'py-2.5' : 'py-3'} align-middle`}>
                  {c.render ? c.render(row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
