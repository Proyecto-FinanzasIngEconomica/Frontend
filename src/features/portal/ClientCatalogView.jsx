import { useCallback, useEffect, useState } from 'react';
import { portalApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { Icon } from '../../components/Icon.jsx';
import { formatMoney } from '../../lib/formatters.js';

export function ClientCatalogView() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await portalApi.products({ page, size: 20 });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = [
    { key: 'id', label: 'ID', tabular: true, render: (r) => `#${r.id}` },
    {
      key: 'name',
      label: 'Producto / servicio',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {r.imageUrl ? <img className="thumb-img" src={r.imageUrl} alt="" /> : null}
          <div>
            <div style={{ fontWeight: 500 }}>{r.name}</div>
            {r.description && (
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{r.description}</div>
            )}
          </div>
        </div>
      ),
    },
    { key: 'brand', label: 'Marca', render: (r) => r.brand || '—' },
    { key: 'unitOfMeasure', label: 'Unidad' },
    {
      key: 'cashPrice',
      label: 'Precio contado',
      align: 'right',
      tabular: true,
      render: (r) => formatMoney(r.cashPrice, r.currency),
    },
    {
      key: 'creditPrice',
      label: 'Precio a crédito',
      align: 'right',
      tabular: true,
      render: (r) => <strong>{formatMoney(r.creditPrice, r.currency)}</strong>,
    },
    {
      key: 'modalities',
      label: 'Modalidades',
      sortable: false,
      render: (r) => (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {r.endOfMonthAllowed && <span className="badge badge-neutral">Fin de mes</span>}
          {r.installmentsAllowed && <span className="badge badge-info">Cuotas</span>}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Catálogo de mi tienda</h1>
          <p>Productos y servicios activos disponibles para compras a crédito en tu tienda.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={load} disabled={loading}>
            <Icon name="refresh" size={14} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      <div className="panel">
        <DataTable
          columns={columns}
          rows={data?.content || []}
          loading={loading}
          error={error}
          onRetry={load}
          pageInfo={data?.page}
          onPageChange={setPage}
          searchPlaceholder="Buscar producto o marca…"
          searchableFields={['name', 'description', 'brand']}
          emptyMessage="La tienda no tiene productos activos en este momento."
        />
      </div>
    </div>
  );
}
