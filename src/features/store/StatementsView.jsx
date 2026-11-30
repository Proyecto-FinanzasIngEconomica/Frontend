import { useCallback, useEffect, useMemo, useState } from 'react';
import { clientsApi, paymentsApi, statementsApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import {
  PaymentDetailContent,
  StatementDetailContent,
} from '../../components/FinancialDetails.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  toIsoLocalDateTime,
} from '../../lib/formatters.js';

export function StatementsView({ storeId }) {
  const [clientIdFilter, setClientIdFilter] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [generateOpen, setGenerateOpen] = useState(false);
  const [detailStatement, setDetailStatement] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [payTarget, setPayTarget] = useState(null);
  const [paidResult, setPaidResult] = useState(null);

  const clientMap = useMemo(() => {
    const map = new Map();
    for (const c of clients) {
      map.set(c.id, [c.name, c.lastName].filter(Boolean).join(' '));
    }
    return map;
  }, [clients]);

  const loadStatements = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await statementsApi.list(storeId, {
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
    loadStatements();
  }, [loadStatements]);

  useEffect(() => {
    clientsApi
      .list(storeId, { page: 0, size: 100 })
      .then((res) => setClients(res?.content || []))
      .catch(() => {});
  }, [storeId]);

  async function openDetail(statementId) {
    setDetailLoading(true);
    setDetailStatement({ id: statementId });
    try {
      const full = await statementsApi.get(storeId, statementId);
      setDetailStatement(full);
    } catch (err) {
      setError(err.message);
      setDetailStatement(null);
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
    {
      key: 'status',
      label: 'Estado',
      render: (r) => <StatusBadge status={r.status} />,
    },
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
          <h1>Estados de cuenta</h1>
          <p>
            Emite el estado del último ciclo cerrado de un cliente y consulta las cuotas vencidas
            arrastradas con mora proyectada.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={loadStatements} disabled={loading}>
            <Icon name="refresh" size={14} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setNotice('');
              setGenerateOpen(true);
            }}
          >
            <Icon name="plus" size={14} />
            <span>Emitir estado de cuenta</span>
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
          onRetry={loadStatements}
          pageInfo={data?.page}
          onPageChange={setPage}
          emptyMessage="No hay estados de cuenta emitidos."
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
              Ver detalle
            </button>
          )}
        />
      </div>

      {generateOpen && (
        <GenerateStatementModal
          storeId={storeId}
          clients={clients}
          onClose={() => setGenerateOpen(false)}
          onGenerated={(created) => {
            setGenerateOpen(false);
            setNotice(
              `Estado de cuenta #${created.id} emitido (${formatMoney(created.totalToPay, created.currency)}).`,
            );
            setDetailStatement(created);
            loadStatements();
          }}
        />
      )}

      {detailStatement && (
        <Modal
          title={`Estado de cuenta #${detailStatement.id}`}
          onClose={() => setDetailStatement(null)}
          size="lg"
        >
          {detailLoading ? (
            <div className="empty-state" role="status">
              Cargando detalle del estado de cuenta…
            </div>
          ) : (
            <StatementDetailContent
              statement={detailStatement}
              onPayClick={(st) => {
                setDetailStatement(null);
                setPayTarget(st);
              }}
            />
          )}
        </Modal>
      )}

      {payTarget && (
        <QuickPayModal
          storeId={storeId}
          statement={payTarget}
          onClose={() => setPayTarget(null)}
          onPaid={(payment) => {
            setPayTarget(null);
            setNotice(
              `Pago #${payment.id} registrado por ${formatMoney(payment.totalPaid, payment.currency)}.`,
            );
            setPaidResult(payment);
            loadStatements();
          }}
        />
      )}

      {paidResult && (
        <Modal
          title={`Pago registrado #${paidResult.id}`}
          onClose={() => setPaidResult(null)}
          size="lg"
        >
          <PaymentDetailContent payment={paidResult} />
        </Modal>
      )}
    </div>
  );
}

function GenerateStatementModal({ storeId, clients, onClose, onGenerated }) {
  const [clientId, setClientId] = useState('');
  const [asOf, setAsOf] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!clientId) {
      setError('Selecciona un cliente.');
      return;
    }

    setPending(true);
    try {
      const created = await statementsApi.generate(
        storeId,
        Number(clientId),
        asOf ? toIsoLocalDateTime(asOf) : undefined,
      );
      onGenerated(created);
    } catch (err) {
      setError(err.message || 'No se pudo emitir el estado de cuenta.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal title="Emitir estado de cuenta" onClose={onClose}>
      <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
        Factura el último ciclo cuyo corte ya pasó. Puedes indicar una fecha de referencia{' '}
        <code>asOf</code> para simular cortes posteriores o demostraciones.
      </p>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
          <div className="form-field">
            <label htmlFor="st-client">Cliente *</label>
            <select
              id="st-client"
              className="select"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              disabled={pending}
              required
            >
              <option value="">Selecciona un cliente</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {[c.name, c.lastName].filter(Boolean).join(' ')} · {c.documentNumber} (#{c.id})
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="st-asof">Fecha y hora de referencia asOf (opcional)</label>
            <input
              id="st-asof"
              type="datetime-local"
              step="1"
              className="input tabular"
              value={asOf}
              onChange={(e) => setAsOf(e.target.value)}
              disabled={pending}
            />
            <span className="field-hint">Si se omite, el servidor usa la hora actual.</span>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Emitiendo…' : 'Emitir estado'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function QuickPayModal({ storeId, statement, onClose, onPaid }) {
  const [amount, setAmount] = useState(String(statement.totalToPay));
  const [paidAt, setPaidAt] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const num = Number(amount);
    if (Number.isNaN(num) || num <= 0) {
      setError('El monto debe ser mayor a cero.');
      return;
    }

    setPending(true);
    try {
      const payment = await paymentsApi.pay(storeId, statement.id, {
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
    <Modal title={`Registrar pago · Estado #${statement.id}`} onClose={onClose}>
      <div className="alert alert-info">
        <div>
          No se admiten pagos parciales ni excedentes. El total proyectado al{' '}
          <strong className="tabular">{formatDate(statement.paymentDate)}</strong> es{' '}
          <strong className="tabular">
            {formatMoney(statement.totalToPay, statement.currency)}
          </strong>
          . Si se paga después del vencimiento, la mora real se recalcula a la fecha del pago.
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
          <div className="form-field">
            <label htmlFor="qpay-amount">Monto exacto ({statement.currency}) *</label>
            <input
              id="qpay-amount"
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
            <label htmlFor="qpay-date">Fecha y hora de pago (opcional)</label>
            <input
              id="qpay-date"
              type="datetime-local"
              step="1"
              className="input tabular"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
              disabled={pending}
            />
            <span className="field-hint">
              No puede ser futura ni anterior a la emisión ({formatDateTime(statement.issuedAt)}).
            </span>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Validando pago…' : 'Confirmar pago'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
