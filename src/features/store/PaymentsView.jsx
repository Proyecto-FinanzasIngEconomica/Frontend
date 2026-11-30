import { useCallback, useEffect, useMemo, useState } from 'react';
import { clientsApi, paymentsApi, statementsApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { PaymentDetailContent } from '../../components/FinancialDetails.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  toIsoLocalDateTime,
} from '../../lib/formatters.js';

export function PaymentsView({ storeId }) {
  const [clientIdFilter, setClientIdFilter] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [payOpen, setPayOpen] = useState(false);
  const [detailPayment, setDetailPayment] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const clientMap = useMemo(() => {
    const map = new Map();
    for (const c of clients) {
      map.set(c.id, [c.name, c.lastName].filter(Boolean).join(' '));
    }
    return map;
  }, [clients]);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await paymentsApi.list(storeId, {
        clientId: clientIdFilter ? Number(clientIdFilter) : undefined,
        page,
        size: 20,
      });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [storeId, clientIdFilter, page]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    clientsApi
      .list(storeId, { page: 0, size: 100 })
      .then((res) => setClients(res?.content || []))
      .catch(() => {});
  }, [storeId]);

  async function openDetail(paymentId) {
    setDetailLoading(true);
    setDetailPayment({ id: paymentId });
    try {
      const full = await paymentsApi.get(storeId, paymentId);
      setDetailPayment(full);
    } catch (err) {
      setError(err.message);
      setDetailPayment(null);
    } finally {
      setDetailLoading(false);
    }
  }

  const columns = [
    { key: 'id', label: 'ID', tabular: true, render: (r) => `#${r.id}` },
    {
      key: 'clientId',
      label: 'Cliente',
      render: (r) => {
        const name = clientMap.get(r.clientId);
        return name ? `${name} (#${r.clientId})` : `Cliente #${r.clientId}`;
      },
    },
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
          <h1>Pagos recibidos</h1>
          <p>
            Cada pago liquida un estado de cuenta vigente (`ISSUED`) por el monto exacto a la fecha
            real de pago y libera el capital en la línea de crédito.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={loadPayments} disabled={loading}>
            <Icon name="refresh" size={14} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setNotice('');
              setPayOpen(true);
            }}
          >
            <Icon name="plus" size={14} />
            <span>Registrar pago</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="alert alert-success" role="status">
          <span>{notice}</span>
          <button type="button" className="btn btn-sm" onClick={() => setNotice('')}>
            Cerrar
          </button>
        </div>
      )}

      <div className="panel">
        <DataTable
          columns={columns}
          rows={data?.content || []}
          loading={loading}
          error={error}
          onRetry={loadPayments}
          pageInfo={data?.page}
          onPageChange={setPage}
          emptyMessage="No hay pagos registrados."
          toolbarExtra={
            <select
              className="select toolbar-select"
              aria-label="Filtrar por cliente"
              value={clientIdFilter}
              onChange={(e) => {
                setClientIdFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">Todos los clientes</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {[c.name, c.lastName].filter(Boolean).join(' ')} (#{c.id})
                </option>
              ))}
            </select>
          }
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

      {payOpen && (
        <RegisterPaymentModal
          storeId={storeId}
          clientMap={clientMap}
          onClose={() => setPayOpen(false)}
          onPaid={(payment) => {
            setPayOpen(false);
            setNotice(
              `Pago #${payment.id} registrado por ${formatMoney(payment.totalPaid, payment.currency)}.`,
            );
            setDetailPayment(payment);
            loadPayments();
          }}
        />
      )}

      {detailPayment && (
        <Modal
          title={`Detalle de pago #${detailPayment.id}`}
          onClose={() => setDetailPayment(null)}
          size="lg"
        >
          {detailLoading ? (
            <div className="empty-state" role="status">
              Cargando imputación por cuota…
            </div>
          ) : (
            <PaymentDetailContent payment={detailPayment} />
          )}
        </Modal>
      )}
    </div>
  );
}

function RegisterPaymentModal({ storeId, clientMap, onClose, onPaid }) {
  const [issuedStatements, setIssuedStatements] = useState([]);
  const [loadingStatements, setLoadingStatements] = useState(true);
  const [statementId, setStatementId] = useState('');
  const [amount, setAmount] = useState('');
  const [paidAt, setPaidAt] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    statementsApi
      .list(storeId, { page: 0, size: 100 })
      .then((res) => {
        const issued = (res?.content || []).filter((s) => s.status === 'ISSUED');
        setIssuedStatements(issued);
      })
      .catch(() => {})
      .finally(() => setLoadingStatements(false));
  }, [storeId]);

  const selectedStatement = useMemo(
    () => issuedStatements.find((s) => String(s.id) === String(statementId)) || null,
    [issuedStatements, statementId],
  );

  function handleSelectStatement(nextId) {
    setStatementId(nextId);
    const found = issuedStatements.find((s) => String(s.id) === String(nextId));
    if (found) {
      setAmount(String(found.totalToPay));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!statementId) {
      setError('Selecciona un estado de cuenta vigente (ISSUED).');
      return;
    }
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) {
      setError('El monto recibido debe ser mayor a 0.');
      return;
    }

    setPending(true);
    try {
      const payment = await paymentsApi.pay(storeId, Number(statementId), {
        amount: Number(num.toFixed(2)),
        ...(paidAt ? { paidAt: toIsoLocalDateTime(paidAt) } : {}),
      });
      onPaid(payment);
    } catch (err) {
      setError(err.message || 'No se pudo registrar el pago.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal title="Registrar pago de estado de cuenta" onClose={onClose}>
      <div className="alert alert-info">
        Solo puede pagarse el estado <strong>ISSUED</strong> más reciente por el total exacto a la
        fecha real del pago (incluyendo mora si ya venció).
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
          <div className="form-field">
            <label htmlFor="pay-statement">Estado de cuenta vigente *</label>
            <select
              id="pay-statement"
              className="select"
              value={statementId}
              onChange={(e) => handleSelectStatement(e.target.value)}
              disabled={pending || loadingStatements}
              required
            >
              <option value="">
                {loadingStatements
                  ? 'Cargando estados vigentes…'
                  : issuedStatements.length === 0
                    ? 'No hay estados ISSUED pendientes de pago'
                    : 'Selecciona un estado de cuenta'}
              </option>
              {issuedStatements.map((s) => {
                const name = clientMap.get(s.clientId) || `Cliente #${s.clientId}`;
                return (
                  <option key={s.id} value={s.id}>
                    Estado #{s.id} · {name} · Vence {formatDate(s.paymentDate)} ·{' '}
                    {formatMoney(s.totalToPay, s.currency)}
                  </option>
                );
              })}
            </select>
          </div>

          {selectedStatement && (
            <div className="panel" style={{ padding: 12, background: 'var(--bg-subtle)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Emisión:{' '}
                <strong className="tabular">{formatDateTime(selectedStatement.issuedAt)}</strong> ·
                Vencimiento:{' '}
                <strong className="tabular">{formatDate(selectedStatement.paymentDate)}</strong> ·
                Total proyectado:{' '}
                <strong className="tabular" style={{ color: 'var(--blue)' }}>
                  {formatMoney(selectedStatement.totalToPay, selectedStatement.currency)}
                </strong>
              </div>
            </div>
          )}

          <div className="form-field">
            <label htmlFor="pay-amount">Monto recibido *</label>
            <input
              id="pay-amount"
              type="number"
              className="input tabular"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={pending}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="pay-date">Fecha y hora del pago (opcional)</label>
            <input
              id="pay-date"
              type="datetime-local"
              step="1"
              className="input tabular"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
              disabled={pending}
            />
            <span className="field-hint">
              Si se omite, el servidor usa la hora actual. No admite fechas futuras.
            </span>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={pending || issuedStatements.length === 0}
          >
            {pending ? 'Procesando…' : 'Registrar pago'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
