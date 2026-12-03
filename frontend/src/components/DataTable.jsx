import { Search, X } from 'lucide-react'

/**
 * Reusable animated data table with search, skeleton loading and empty state.
 * columns: [{ key, label, render?, className? }]
 */
export default function DataTable({ columns, rows, loading, emptyText = 'No records found', searchable = true, searchKeys, toolbar, rowClassName }) {
  const searchTerm = '' // search is handled by parent for server-side, or here for client-side
  return (
    <div className="card p-0 animate-fade-in">
      {(searchable || toolbar) && (
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between p-4 border-b border-gray-100">
          {searchable && (
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                className="input pl-9"
                onChange={(e) => rows?.onSearch?.(e.target.value)}
                data-search="1"
              />
            </div>
          )}
          {toolbar}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px]">
          <thead>
            <tr className="bg-gray-50/70">
              {columns.map((c) => (
                <th key={c.key} className="table-header">{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className={loading ? 'opacity-50 pointer-events-none transition-opacity' : 'transition-opacity'}>
            {loading && !rows?.length ? (
              [...Array(4)].map((_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key} className="table-cell">
                      <div className="h-4 skeleton rounded" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows?.length ? (
              rows.map((row, i) => (
                <tr key={row._id || i} className={`border-t border-gray-50 hover:bg-primary-50/40 transition-colors table-row-enter ${typeof rowClassName === 'function' ? rowClassName(row) || '' : ''}`} style={{ animationDelay: `${i * 40}ms` }}>
                  {columns.map((c) => (
                    <td key={c.key} className={`table-cell ${c.className || ''}`}>
                      {c.render ? c.render(row) : row[c.key]}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-sm text-gray-400">{emptyText}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function ClientSearchInput({ value, onChange, placeholder = 'Search...' }) {
  return (
    <div className="relative w-full sm:w-64">
      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input pl-9 pr-8"
      />
      {value && (
        <button onClick={() => onChange('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
          <X size={14} />
        </button>
      )}
    </div>
  )
}
