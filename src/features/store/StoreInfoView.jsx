import { useCallback, useEffect, useState } from 'react';
import { storesApi } from '../../api/services.js';
import { DetailGrid } from '../../components/DetailGrid.jsx';
import { Icon } from '../../components/Icon.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';

export function StoreInfoView({ storeId }) {
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await storesApi.get(storeId);
      setStore(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Mi tienda</h1>
          <p>Datos institucionales registrados para tu comercio en CrediFlow.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={load} disabled={loading}>
            <Icon name="refresh" size={14} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2>Información del comercio</h2>
          {store && <StatusBadge status={store.status} />}
        </div>
        <div className="panel-body">
          {error ? (
            <div className="alert alert-danger" role="alert">
              <span>{error}</span>
              <button type="button" className="btn btn-sm" onClick={load}>
                Reintentar
              </button>
            </div>
          ) : loading ? (
            <div className="empty-state" role="status">
              Cargando datos de la tienda…
            </div>
          ) : store ? (
            <DetailGrid
              items={[
                { label: 'ID de tienda', value: `#${store.id}`, tabular: true },
                { label: 'Nombre comercial', value: store.name },
                { label: 'Razón social', value: store.legalName || '—' },
                { label: 'RUC', value: store.ruc, tabular: true },
                { label: 'Giro de negocio', value: store.businessType?.name || '—' },
                { label: 'Teléfono', value: store.phone || '—', tabular: true },
                { label: 'Correo electrónico', value: store.email || '—' },
                { label: 'Dirección', value: store.address || '—' },
              ]}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
