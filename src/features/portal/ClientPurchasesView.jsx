import { useCallback, useEffect, useState } from 'react';
import { portalApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { PurchaseDetailContent } from '../../components/FinancialDetails.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import { MODALITY_LABELS } from '../../lib/enums.js';
import { formatDate, formatDateTime, formatMoney } from '../../lib/formatters.js';

export function ClientPurchasesView() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await portalApi.purchases({ page, size: 20 });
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

  async function openDetail(id) {
    setDetailLoading(true);
    setDetail({ id });
    try {
      const full = await portalApi.purchaseDetail(id);
      setDetail(full);
    } catch (err) {
      setError(err.message);
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }

  const columns = [
    { key: 'id', label: 'ID', tabular: true, render: (r) => `#${r.id}` },
    {
      key: 'purchasedAt',
      label: 'Fecha',
      tabular: true,
      render: (r) => formatDateTime(r.purchasedAt),
    },
    {
      key: 'modality',
      label: 'Modalidad',
      render: (r) =>
        `${MODALITY_LABELS[r.modality] || r.modality} (${r.installmentCount} ${r.installmentCount === 1 ? 'cuota' : 'cuotas'})`,
    },
    {
      key: 'itemsTotal',
      label: 'Productos',
      align: 'right',
      tabular: true,
      render: (r) => formatMoney(r.itemsTotal, r.currency),
    },
    {
      key: 'totalToPay',
      label: 'Total a pagar',
      align: 'right',
      tabular: true,
      render: (r) => <strong>{formatMoney(r.totalToPay, r.currency)}</strong>,
    },
    {
      key: 'cyclePaymentDate',
      label: 'Pago del ciclo',
      tabular: true,
      render: (r) => formatDate(r.cyclePaymentDate),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Mis compras a crédito</h1>
          <p>Detalle de tus compras registradas por la tienda y su cronograma de cuotas.</p>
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
          emptyMessage="Aún no tienes compras a crédito registradas."
          actions={(row) => (
            <button
              type="button"
              className="btn btn-sm btn-soft"
              onClick={() => openDetail(row.id)}
            >
              Ver cronograma
            </button>
          )}
        />
      </div>

      {detail && (
        <Modal
          title={`Compra #${detail.id}`}
          onClose={() => setDetail(null)}
          size="lg"
        >
          {detailLoading ? (
            <div className="empty-state" role="status">
              Cargando detalle de compra…
            </div>
          ) : (
            <PurchaseDetailContent purchase={detail} />
          )}
        </Modal>
      )}
    </div>
  );
}
