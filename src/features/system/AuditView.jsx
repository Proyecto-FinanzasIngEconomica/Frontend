import { useCallback, useEffect, useState } from 'react';
import { auditApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { Icon } from '../../components/Icon.jsx';
import { AUDIT_ACTIONS, AUDIT_ACTION_LABELS } from '../../lib/enums.js';
import { formatDateTime } from '../../lib/formatters.js';

export function AuditView() {
  const [filters, setFilters] = useState({
    storeId: '',
    action: '',
    userId: '',
    from: '',
    to: '',
  });
  const [applied, setApplied] = useState({});
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditApi.search({
        storeId: applied.storeId ? Number(applied.storeId) : undefined,
        action: applied.action || undefined,
        userId: applied.userId ? Number(applied.userId) : undefined,
        from: applied.from || undefined,
        to: applied.to || undefined,
        page,
        size: 20,
      });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => {
    loadAudit();
  }, [loadAudit]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(0);
    setApplied({ ...filters });
  }

  function handleClear() {
    const empty = { storeId: '', action: '', userId: '', from: '', to: '' };
    setFilters(empty);
    setApplied({});
    setPage(0);
  }

  const columns = [
    { key: 'id', label: 'ID', tabular: true, render: (r) => `#${r.id}` },
    {
      key: 'occurredAt',
      label: 'Fecha y hora',
      tabular: true,
      render: (r) => formatDateTime(r.occurredAt),
    },
    {
      key: 'action',
      label: 'Acción',
      render: (r) => (
        <span className={`badge ${r.action === 'LOGIN_FAILED' ? 'badge-danger' : 'badge-info'}`}>
          {AUDIT_ACTION_LABELS[r.action] || r.action}
        </span>
      ),
    },
    { key: 'username', label: 'Usuario', render: (r) => r.username || '—' },
    {
      key: 'userId',
      label: 'ID Usuario',
      align: 'right',
      tabular: true,
      render: (r) => r.userId ?? '—',
    },
    {
      key: 'storeId',
      label: 'ID Tienda',
      align: 'right',
      tabular: true,
      render: (r) => r.storeId ?? 'Global',
    },
    {
      key: 'entityType',
      label: 'Recurso',
      render: (r) =>
        r.entityType ? `${r.entityType}${r.entityId ? ` #${r.entityId}` : ''}` : '—',
    },
    { key: 'detail', label: 'Detalle', render: (r) => r.detail || '—' },
    { key: 'ip', label: 'IP', tabular: true, render: (r) => r.ip || '—' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Auditoría global del sistema</h1>
          <p>Registro inmutable de accesos, compras y pagos en toda la plataforma.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={loadAudit} disabled={loading}>
            <Icon name="refresh" size={14} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <form className="panel-body" onSubmit={handleSearch}>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="audit-action">Acción</label>
              <select
                id="audit-action"
                className="select"
                value={filters.action}
                onChange={(e) => setFilters({ ...filters, action: e.target.value })}
              >
                <option value="">Todas</option>
                {AUDIT_ACTIONS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="audit-store">ID de tienda</label>
              <input
                id="audit-store"
                type="number"
                min={1}
                className="input tabular"
                placeholder="Ej. 1"
                value={filters.storeId}
                onChange={(e) => setFilters({ ...filters, storeId: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="audit-user">ID de usuario</label>
              <input
                id="audit-user"
                type="number"
                min={1}
                className="input tabular"
                placeholder="Ej. 2"
                value={filters.userId}
                onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="audit-from">Desde</label>
              <input
                id="audit-from"
                type="date"
                className="input tabular"
                value={filters.from}
                onChange={(e) => setFilters({ ...filters, from: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="audit-to">Hasta (inclusive)</label>
              <input
                id="audit-to"
                type="date"
                className="input tabular"
                value={filters.to}
                onChange={(e) => setFilters({ ...filters, to: e.target.value })}
              />
            </div>
          </div>

          <div className="form-actions" style={{ marginTop: 14, paddingTop: 12 }}>
            <button type="button" className="btn" onClick={handleClear}>
              Limpiar filtros
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              Aplicar filtros
            </button>
          </div>
        </form>
      </div>

      <div className="panel">
        <DataTable
          columns={columns}
          rows={data?.content || []}
          loading={loading}
          error={error}
          onRetry={loadAudit}
          pageInfo={data?.page}
          onPageChange={setPage}
          emptyMessage="No se encontraron eventos de auditoría con los criterios actuales."
        />
      </div>
    </div>
  );
}
