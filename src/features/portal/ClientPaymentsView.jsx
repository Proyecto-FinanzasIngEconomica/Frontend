import { useCallback, useEffect, useState } from 'react';
import { portalApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { PaymentDetailContent } from '../../components/FinancialDetails.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import { formatDateTime, formatMoney } from '../../lib/formatters.js';

export function ClientPaymentsView() {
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
      const res = await portalApi.payments({ page, size: 20 });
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
      const full = await portalApi.paymentDetail(id);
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
      key: 'statementId',
      label: 'Estado de cuenta',
      tabular: true,
      render: (r) => `#${r.statementId}`,
    },
    {
      key: 'paidAt',
      label: 'Fecha de pago',
      tabular: true,
      render: (r) => formatDateTime(r.paidAt),
    },
    {
      key: 'lateInterestPaid',
      label: 'Mora pagada',
      align: 'right',
      tabular: true,
      render: (r) => formatMoney(r.lateInterestPaid, r.currency),
    },
    {
      key: 'totalPaid',
      label: 'Total pagado',
      align: 'right',
      tabular: true,
      render: (r) => <strong>{formatMoney(r.totalPaid, r.currency)}</strong>,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Mis pagos</h1>
          <p>Historial de pagos registrados y su imputación por mora, interés y capital.</p>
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
          emptyMessage="Aún no tienes pagos registrados."
          actions={(row) => (
            <button
              type="button"
              className="btn btn-sm btn-soft"
              onClick={() => openDetail(row.id)}
            >
              Ver imputación
            </button>
          )}
        />
      </div>

      {detail && (
        <Modal
          title={`Detalle de pago #${detail.id}`}
          onClose={() => setDetail(null)}
          size="lg"
        >
          {detailLoading ? (
            <div className="empty-state" role="status">
              Cargando imputación por cuota…
            </div>
          ) : (
            <PaymentDetailContent payment={detail} />
          )}
        </Modal>
      )}
    </div>
  );
}
