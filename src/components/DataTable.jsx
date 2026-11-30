import { useMemo, useState } from 'react';
import { Icon } from './Icon.jsx';

export function DataTable({
  columns,
  rows,
  rowKey = (row, idx) => row.id ?? idx,
  emptyMessage = 'No hay registros para mostrar.',
  loading = false,
  error = '',
  onRetry,
  pageInfo,
  onPageChange,
  searchPlaceholder = '',
  searchableFields = [],
  actions,
  toolbarExtra = null,
}) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');

  const filteredRows = useMemo(() => {
    let list = Array.isArray(rows) ? rows : [];
    const term = search.trim().toLowerCase();
    if (term && searchableFields.length > 0) {
      list = list.filter((row) =>
        searchableFields.some((field) => {
          const val = typeof field === 'function' ? field(row) : row[field];
          return String(val ?? '')
            .toLowerCase()
            .includes(term);
        }),
      );
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      list = [...list].sort((a, b) => {
        const av = col?.sortValue ? col.sortValue(a) : a[sortKey];
        const bv = col?.sortValue ? col.sortValue(b) : b[sortKey];
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortDir === 'asc' ? av - bv : bv - av;
        }
        return sortDir === 'asc'
          ? String(av).localeCompare(String(bv), 'es')
          : String(bv).localeCompare(String(av), 'es');
      });
    }
    return list;
  }, [rows, search, searchableFields, sortKey, sortDir, columns]);

  function toggleSort(key) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  }

  return (
    <div>
      {(searchPlaceholder || toolbarExtra) && (
        <div className="toolbar">
          <div className="toolbar-group">{toolbarExtra}</div>
          {searchPlaceholder && (
            <input
              type="search"
              className="input toolbar-input"
              placeholder={searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label={searchPlaceholder}
            />
          )}
        </div>
      )}

      {error ? (
        <div className="panel-body">
          <div className="alert alert-danger" role="alert">
            <span>{error}</span>
            {onRetry && (
              <button type="button" className="btn btn-sm" onClick={onRetry}>
                Reintentar
              </button>
            )}
          </div>
        </div>
      ) : loading ? (
        <div className="empty-state" role="status">
          Cargando información…
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="empty-state">{emptyMessage}</div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={col.align === 'right' ? 'align-right' : ''}
                  >
                    {col.sortable !== false ? (
                      <button
                        type="button"
                        className="sort-btn"
                        onClick={() => toggleSort(col.key)}
                        title="Ordenar columna"
                      >
                        <span>{col.label}</span>
                        <Icon name="sort" size={12} />
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
                {actions && (
                  <th scope="col" className="align-right">
                    Acciones
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, idx) => (
                <tr key={rowKey(row, idx)}>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={[
                        col.align === 'right' ? 'align-right' : '',
                        col.tabular ? 'tabular' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {col.render ? col.render(row) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                  {actions && (
                    <td className="align-right">
                      <div className="table-actions">{actions(row)}</div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pageInfo && pageInfo.totalPages > 1 && (
        <div className="pagination-bar">
          <span className="tabular">
            Página {pageInfo.number + 1} de {pageInfo.totalPages} · {pageInfo.totalElements}{' '}
            registros
          </span>
          <div className="toolbar-group">
            <button
              type="button"
              className="btn btn-sm"
              disabled={pageInfo.number <= 0 || loading}
              onClick={() => onPageChange(pageInfo.number - 1)}
            >
              Anterior
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={pageInfo.number + 1 >= pageInfo.totalPages || loading}
              onClick={() => onPageChange(pageInfo.number + 1)}
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
