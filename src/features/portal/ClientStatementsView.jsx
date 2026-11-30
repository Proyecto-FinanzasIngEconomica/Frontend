import { useCallback, useEffect, useState } from 'react';
import { portalApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { StatementDetailContent } from '../../components/FinancialDetails.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { formatDate, formatDateTime, formatMoney } from '../../lib/formatters.js';

export function ClientStatementsView() {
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
      const res = await portalApi.statements({ page, size: 20 });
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
      const full = await portalApi.statementDetail(id);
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
      key: 'cycleCutoffDate',
      label: 'Corte',
      tabular: true,
      render: (r) => formatDate(r.cycleCutoffDate),
    },
    {
      key: 'paymentDate',
      label: 'Fecha de pago',
      tabular: true,
      render: (r) => formatDate(r.paymentDate),
    },
    {
      key: 'issuedAt',
      label: 'Emitido',
      tabular: true,
      render: (r) => formatDateTime(r.issuedAt),
    },
    { key: 'status', label: 'Estado', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'totalToPay',
      label: 'Total emitido',
      align: 'right',
      tabular: true,
      render: (r) => <strong>{formatMoney(r.totalToPay, r.currency)}</strong>,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Mis estados de cuenta</h1>
          <p>
            Estados emitidos por ciclo. Si tienes un estado vencido, el pago real se calcula en la
            tienda con la mora hasta la fecha del pago.
          </p>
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
          emptyMessage="Aún no tienes estados de cuenta emitidos."
          actions={(row) => (
            <button
              type="button"
              className="btn btn-sm btn-soft"
              onClick={() => openDetail(row.id)}
            >
              Ver detalle
            </button>
          )}
        />
      </div>

      {detail && (
        <Modal
          title={`Estado de cuenta #${detail.id}`}
          onClose={() => setDetail(null)}
          size="lg"
        >
          {detailLoading ? (
            <div className="empty-state" role="status">
              Cargando detalle del estado de cuenta…
            </div>
          ) : (
            <StatementDetailContent statement={detail} />
          )}
        </Modal>
      )}
    </div>
  );
}
