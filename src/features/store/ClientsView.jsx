import { useCallback, useEffect, useState } from 'react';
import { accountsApi, clientsApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { DetailGrid } from '../../components/DetailGrid.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import {
  CAPITALIZATION_PERIODS,
  CURRENCIES,
  DOCUMENT_TYPES,
  RATE_PERIODS,
  RATE_TYPES,
} from '../../lib/enums.js';
import {
  formatDate,
  formatMoney,
  formatRateDescriptor,
  formatRatePercent,
  previewTeaFromRate,
} from '../../lib/formatters.js';

export function ClientsView({ storeId }) {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [editClient, setEditClient] = useState(null);
  const [detailClient, setDetailClient] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivating, setDeactivating] = useState(false);

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await clientsApi.list(storeId, {
        status: statusFilter || undefined,
        page,
        size: 20,
      });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [storeId, statusFilter, page]);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  async function confirmDeactivate() {
    if (!deactivateTarget) return;
    setDeactivating(true);
    setError('');
    try {
      await clientsApi.deactivate(storeId, deactivateTarget.id);
      setNotice(`Cliente ${deactivateTarget.name} dado de baja.`);
      setDeactivateTarget(null);
      await loadClients();
    } catch (err) {
      setError(err.message);
      setDeactivateTarget(null);
    } finally {
      setDeactivating(false);
    }
  }

  const columns = [
    { key: 'id', label: 'ID', tabular: true, render: (r) => `#${r.id}` },
    {
      key: 'fullName',
      label: 'Cliente',
      sortValue: (r) => `${r.name} ${r.lastName || ''}`,
      render: (r) => [r.name, r.lastName].filter(Boolean).join(' '),
    },
    {
      key: 'documentNumber',
      label: 'Documento',
      tabular: true,
      render: (r) => `${r.documentType} ${r.documentNumber}`,
    },
    { key: 'phone', label: 'Teléfono', tabular: true, render: (r) => r.phone || '—' },
    { key: 'email', label: 'Correo', render: (r) => r.email || '—' },
    { key: 'status', label: 'Estado', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Clientes y condiciones de crédito</h1>
          <p>
            Administra los clientes de tu tienda, sus líneas de crédito, tasas y cuentas de acceso.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={loadClients} disabled={loading}>
            <Icon name="refresh" size={14} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setNotice('');
              setCreateOpen(true);
            }}
          >
            <Icon name="plus" size={14} />
            <span>Nuevo cliente</span>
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
          onRetry={loadClients}
          pageInfo={data?.page}
          onPageChange={setPage}
          searchPlaceholder="Buscar por nombre o documento…"
          searchableFields={['name', 'lastName', 'documentNumber', 'email']}
          toolbarExtra={
            <select
              className="select toolbar-select"
              aria-label="Filtrar por estado"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">Todos los estados</option>
              <option value="ACTIVE">Activos</option>
              <option value="INACTIVE">Inactivos</option>
            </select>
          }
          actions={(row) => (
            <>
              <button
                type="button"
                className="btn btn-sm btn-soft"
                onClick={() => setDetailClient(row)}
              >
                Crédito y cuenta
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setEditClient(row)}>
                Editar
              </button>
              {row.status === 'ACTIVE' && (
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => setDeactivateTarget(row)}
                >
                  Dar de baja
                </button>
              )}
            </>
          )}
        />
      </div>

      {createOpen && (
        <ClientFormModal
          storeId={storeId}
          onClose={() => setCreateOpen(false)}
          onSaved={(saved) => {
            setCreateOpen(false);
            setNotice(`Cliente "${saved.name}" registrado con ID #${saved.id}.`);
            loadClients();
          }}
        />
      )}

      {editClient && (
        <ClientFormModal
          storeId={storeId}
          client={editClient}
          onClose={() => setEditClient(null)}
          onSaved={(saved) => {
            setEditClient(null);
            setNotice(`Datos de "${saved.name}" actualizados.`);
            loadClients();
          }}
        />
      )}

      {detailClient && (
        <ClientCreditModal
          storeId={storeId}
          client={detailClient}
          onClose={() => setDetailClient(null)}
        />
      )}

      {deactivateTarget && (
        <Modal
          title="Confirmar baja lógica de cliente"
          onClose={() => !deactivating && setDeactivateTarget(null)}
        >
          <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
            ¿Dar de baja al cliente{' '}
            <strong>
              {[deactivateTarget.name, deactivateTarget.lastName].filter(Boolean).join(' ')}
            </strong>
            ? No podrá registrar nuevas compras ni iniciar sesión. Si tiene saldo pendiente de pago,
            el sistema rechazará la baja.
          </p>
          <div className="form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => setDeactivateTarget(null)}
              disabled={deactivating}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={confirmDeactivate}
              disabled={deactivating}
            >
              {deactivating ? 'Procesando…' : 'Confirmar baja'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ClientFormModal({ storeId, client, onClose, onSaved }) {
  const isEdit = Boolean(client);
  const [documentType, setDocumentType] = useState(client?.documentType || 'DNI');
  const [documentNumber, setDocumentNumber] = useState(client?.documentNumber || '');
  const [name, setName] = useState(client?.name || '');
  const [lastName, setLastName] = useState(client?.lastName || '');
  const [phone, setPhone] = useState(client?.phone || '');
  const [email, setEmail] = useState(client?.email || '');
  const [address, setAddress] = useState(client?.address || '');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!isEdit && (documentNumber.trim().length < 8 || documentNumber.trim().length > 20)) {
      setError('El número de documento debe tener entre 8 y 20 caracteres.');
      return;
    }
    if (!name.trim()) {
      setError('El nombre es obligatorio.');
      return;
    }

    setPending(true);
    try {
      const common = {
        name: name.trim(),
        lastName: lastName.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        address: address.trim() || null,
      };
      const saved = isEdit
        ? await clientsApi.update(storeId, client.id, common)
        : await clientsApi.create(storeId, {
            documentType,
            documentNumber: documentNumber.trim(),
            ...common,
          });
      onSaved(saved);
    } catch (err) {
      setError(err.message || 'No se pudo guardar el cliente.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      title={isEdit ? `Editar cliente #${client.id}` : 'Registrar cliente'}
      onClose={onClose}
      size="lg"
    >
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="cli-doctype">Tipo de documento *</label>
            <select
              id="cli-doctype"
              className="select"
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              disabled={pending || isEdit}
            >
              {DOCUMENT_TYPES.map((dt) => (
                <option key={dt.value} value={dt.value}>
                  {dt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="cli-docnum">Número de documento *</label>
            <input
              id="cli-docnum"
              type="text"
              className="input tabular"
              minLength={8}
              maxLength={20}
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              disabled={pending || isEdit}
              required
            />
            {isEdit && <span className="field-hint">El documento no se puede modificar.</span>}
          </div>

          <div className="form-field">
            <label htmlFor="cli-name">Nombres *</label>
            <input
              id="cli-name"
              type="text"
              className="input"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={pending}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="cli-lastname">Apellidos</label>
            <input
              id="cli-lastname"
              type="text"
              className="input"
              maxLength={100}
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="form-field">
            <label htmlFor="cli-phone">Teléfono</label>
            <input
              id="cli-phone"
              type="tel"
              className="input"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="form-field">
            <label htmlFor="cli-email">Correo electrónico</label>
            <input
              id="cli-email"
              type="email"
              className="input"
              maxLength={100}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="form-field full">
            <label htmlFor="cli-address">Dirección</label>
            <input
              id="cli-address"
              type="text"
              className="input"
              maxLength={200}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              disabled={pending}
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Registrar cliente'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ClientCreditModal({ storeId, client, onClose }) {
  const [subtab, setSubtab] = useState('summary');
  const [creditLine, setCreditLine] = useState(null);
  const [activeCondition, setActiveCondition] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const loadCreditData = useCallback(async () => {
    setLoading(true);
    try {
      const [lineRes, condRes, histRes] = await Promise.allSettled([
        clientsApi.getCreditLine(storeId, client.id),
        clientsApi.getActiveCondition(storeId, client.id),
        clientsApi.getConditionHistory(storeId, client.id),
      ]);
      setCreditLine(lineRes.status === 'fulfilled' ? lineRes.value : null);
      setActiveCondition(condRes.status === 'fulfilled' ? condRes.value : null);
      setHistory(
        histRes.status === 'fulfilled' && Array.isArray(histRes.value) ? histRes.value : [],
      );
    } finally {
      setLoading(false);
    }
  }, [storeId, client.id]);

  useEffect(() => {
    loadCreditData();
  }, [loadCreditData]);

  const fullName = [client.name, client.lastName].filter(Boolean).join(' ');
  const usedRatio =
    creditLine && Number(creditLine.creditLimit) > 0
      ? Math.min(100, (Number(creditLine.usedCredit) / Number(creditLine.creditLimit)) * 100)
      : 0;

  return (
    <Modal title={`Cliente #${client.id} · ${fullName}`} onClose={onClose} size="lg">
      <div className="subtabs">
        <button
          type="button"
          className={`subtab ${subtab === 'summary' ? 'active' : ''}`}
          onClick={() => setSubtab('summary')}
        >
          Línea y condición vigente
        </button>
        <button
          type="button"
          className={`subtab ${subtab === 'condition' ? 'active' : ''}`}
          onClick={() => setSubtab('condition')}
        >
          Nueva condición de crédito
        </button>
        <button
          type="button"
          className={`subtab ${subtab === 'history' ? 'active' : ''}`}
          onClick={() => setSubtab('history')}
        >
          Historial ({history.length})
        </button>
        <button
          type="button"
          className={`subtab ${subtab === 'account' ? 'active' : ''}`}
          onClick={() => setSubtab('account')}
        >
          Cuenta de acceso
        </button>
      </div>

      {notice && (
        <div className="alert alert-success" role="status">
          <span>{notice}</span>
          <button type="button" className="btn btn-sm" onClick={() => setNotice('')}>
            Cerrar
          </button>
        </div>
      )}

      {subtab === 'summary' && (
        <div>
          <DetailGrid
            items={[
              {
                label: 'Documento',
                value: `${client.documentType} ${client.documentNumber}`,
                tabular: true,
              },
              { label: 'Estado', value: <StatusBadge status={client.status} /> },
              { label: 'Teléfono', value: client.phone || '—', tabular: true },
              { label: 'Correo', value: client.email || '—' },
              { label: 'Dirección', value: client.address || '—' },
            ]}
          />

          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            {loading ? (
              <div className="empty-state" role="status">
                Consultando línea de crédito…
              </div>
            ) : !activeCondition || !creditLine ? (
              <div className="alert alert-warning">
                <div>
                  Este cliente aún no tiene una condición de crédito vigente. Asígnale una en la
                  pestaña <strong>Nueva condición de crédito</strong> para habilitar compras.
                </div>
              </div>
            ) : (
              <>
                <div className="metrics-grid">
                  <div className="metric-card">
                    <span className="metric-label">Línea autorizada</span>
                    <strong className="metric-value">
                      {formatMoney(creditLine.creditLimit, creditLine.currency)}
                    </strong>
                    <div className="credit-bar-track">
                      <div className="credit-bar-fill" style={{ width: `${usedRatio}%` }} />
                    </div>
                  </div>
                  <div className="metric-card">
                    <span className="metric-label">Capital utilizado</span>
                    <strong className="metric-value">
                      {formatMoney(creditLine.usedCredit, creditLine.currency)}
                    </strong>
                    <span className="metric-note">Solo capital de cuotas pendientes</span>
                  </div>
                  <div className="metric-card">
                    <span className="metric-label">Cupo disponible</span>
                    <strong className="metric-value accent">
                      {formatMoney(creditLine.availableCredit, creditLine.currency)}
                    </strong>
                    <span className="metric-note">Disponible para nuevas compras</span>
                  </div>
                </div>

                <h3 style={{ margin: '14px 0 10px', fontSize: 13, color: 'var(--text-strong)' }}>
                  Condición de crédito vigente (#{activeCondition.id})
                </h3>
                <DetailGrid
                  items={[
                    {
                      label: 'Tasa compensatoria pactada',
                      value: formatRateDescriptor(activeCondition.compensatoryRate),
                      tabular: true,
                    },
                    {
                      label: 'TEA compensatoria',
                      value: formatRatePercent(
                        activeCondition.compensatoryRate?.effectiveAnnualRate,
                        6,
                      ),
                      tabular: true,
                    },
                    {
                      label: 'Tasa moratoria pactada',
                      value: formatRateDescriptor(activeCondition.lateRate),
                      tabular: true,
                    },
                    {
                      label: 'TEA moratoria',
                      value: formatRatePercent(activeCondition.lateRate?.effectiveAnnualRate, 6),
                      tabular: true,
                    },
                    {
                      label: 'Máximo de cuotas',
                      value: `${activeCondition.maxInstallmentMonths} meses`,
                      tabular: true,
                    },
                    {
                      label: 'Corte de ciclo',
                      value: `Día ${activeCondition.cutoffDay} a las ${activeCondition.cutoffTime}`,
                      tabular: true,
                    },
                    {
                      label: 'Día de pago',
                      value: `Día ${activeCondition.paymentDay} de cada mes`,
                      tabular: true,
                    },
                    {
                      label: 'Vigente desde',
                      value: formatDate(activeCondition.validFrom),
                      tabular: true,
                    },
                  ]}
                />
              </>
            )}
          </div>
        </div>
      )}

      {subtab === 'condition' && (
        <CreditConditionForm
          storeId={storeId}
          client={client}
          activeCondition={activeCondition}
          onSaved={async () => {
            setNotice('Condición de crédito registrada y activada.');
            await loadCreditData();
            setSubtab('summary');
          }}
        />
      )}

      {subtab === 'history' && (
        <DataTable
          rows={history}
          emptyMessage="El cliente no registra condiciones de crédito."
          columns={[
            { key: 'id', label: 'ID', tabular: true, render: (r) => `#${r.id}` },
            {
              key: 'validFrom',
              label: 'Desde',
              tabular: true,
              render: (r) => formatDate(r.validFrom),
            },
            {
              key: 'validTo',
              label: 'Hasta',
              tabular: true,
              render: (r) => (r.validTo ? formatDate(r.validTo) : 'Vigente'),
            },
            {
              key: 'creditLimit',
              label: 'Límite',
              align: 'right',
              tabular: true,
              render: (r) => formatMoney(r.creditLimit, r.currency),
            },
            {
              key: 'compTea',
              label: 'TEA Comp.',
              align: 'right',
              tabular: true,
              render: (r) => formatRatePercent(r.compensatoryRate?.effectiveAnnualRate, 4),
            },
            {
              key: 'lateTea',
              label: 'TEA Mora',
              align: 'right',
              tabular: true,
              render: (r) => formatRatePercent(r.lateRate?.effectiveAnnualRate, 4),
            },
            {
              key: 'cycle',
              label: 'Corte / Pago',
              tabular: true,
              render: (r) => `Día ${r.cutoffDay} (${r.cutoffTime}) / Día ${r.paymentDay}`,
            },
            {
              key: 'active',
              label: 'Estado',
              render: (r) => (
                <StatusBadge
                  status={r.active ? 'ACTIVE' : 'INACTIVE'}
                  label={r.active ? 'Vigente' : 'Cerrada'}
                />
              ),
            },
          ]}
        />
      )}

      {subtab === 'account' && (
        <ClientAccountForm
          storeId={storeId}
          client={client}
          onCreated={(acc) => {
            setNotice(`Cuenta "${acc.username}" creada para el portal del cliente.`);
          }}
        />
      )}
    </Modal>
  );
}

function CreditConditionForm({ storeId, client, activeCondition, onSaved }) {
  const [creditLimit, setCreditLimit] = useState(
    activeCondition ? String(activeCondition.creditLimit) : '1000.00',
  );
  const [currency, setCurrency] = useState(activeCondition?.currency || 'PEN');
  const [maxInstallmentMonths, setMaxInstallmentMonths] = useState(
    activeCondition ? String(activeCondition.maxInstallmentMonths) : '12',
  );
  const [cutoffDay, setCutoffDay] = useState(
    activeCondition ? String(activeCondition.cutoffDay) : '20',
  );
  const [cutoffTime, setCutoffTime] = useState(
    activeCondition?.cutoffTime ? String(activeCondition.cutoffTime).slice(0, 5) : '18:00',
  );
  const [paymentDay, setPaymentDay] = useState(
    activeCondition ? String(activeCondition.paymentDay) : '26',
  );

  const [compRate, setCompRate] = useState({
    type: 'NOMINAL',
    percentValue: '36',
    period: 'ANNUAL',
    capitalization: 'MONTHLY',
  });
  const [lateRate, setLateRate] = useState({
    type: 'NOMINAL',
    percentValue: '48',
    period: 'ANNUAL',
    capitalization: 'MONTHLY',
  });

  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const compTeaPreview = previewTeaFromRate(compRate);
  const lateTeaPreview = previewTeaFromRate(lateRate);

  function toRatePayload(r) {
    const pct = Number(r.percentValue);
    return {
      type: r.type,
      value: Number((pct / 100).toFixed(9)),
      period: r.period,
      ...(r.type === 'NOMINAL' ? { capitalization: r.capitalization } : {}),
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    const limit = Number(creditLimit);
    if (Number.isNaN(limit) || limit <= 0) {
      setError('El límite de crédito debe ser mayor a 0.');
      return;
    }
    const maxMonths = Number(maxInstallmentMonths);
    const cut = Number(cutoffDay);
    const pay = Number(paymentDay);
    if (maxMonths < 1 || maxMonths > 60) {
      setError('El máximo de cuotas debe estar entre 1 y 60.');
      return;
    }
    if (cut < 1 || cut > 30 || pay < 1 || pay > 30) {
      setError('El día de corte y día de pago deben estar entre 1 y 30 (mes comercial).');
      return;
    }
    if (!cutoffTime) {
      setError('La hora de corte es obligatoria.');
      return;
    }
    const normalizedTime = cutoffTime.length === 5 ? `${cutoffTime}:00` : cutoffTime;

    setPending(true);
    try {
      await clientsApi.createCondition(storeId, client.id, {
        creditLimit: Number(limit.toFixed(2)),
        currency,
        compensatoryRate: toRatePayload(compRate),
        lateRate: toRatePayload(lateRate),
        maxInstallmentMonths: maxMonths,
        cutoffDay: cut,
        cutoffTime: normalizedTime,
        paymentDay: pay,
      });
      await onSaved();
    } catch (err) {
      setError(err.message || 'No se pudo registrar la condición de crédito.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {activeCondition && (
        <div className="alert alert-info">
          Al guardar, la condición vigente actual se cerrará y las compras futuras usarán la nueva.
          Las compras ya registradas conservan sus tasas originales.
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="cc-limit">Límite de crédito *</label>
          <input
            id="cc-limit"
            type="number"
            className="input tabular"
            min="0.01"
            step="0.01"
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            disabled={pending}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="cc-currency">Moneda *</label>
          <select
            id="cc-currency"
            className="select"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            disabled={pending}
          >
            {CURRENCIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="cc-months">Máximo de cuotas (1–60) *</label>
          <input
            id="cc-months"
            type="number"
            className="input tabular"
            min={1}
            max={60}
            value={maxInstallmentMonths}
            onChange={(e) => setMaxInstallmentMonths(e.target.value)}
            disabled={pending}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="cc-cutday">Día de corte (1–30) *</label>
          <input
            id="cc-cutday"
            type="number"
            className="input tabular"
            min={1}
            max={30}
            value={cutoffDay}
            onChange={(e) => setCutoffDay(e.target.value)}
            disabled={pending}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="cc-cuttime">Hora de corte *</label>
          <input
            id="cc-cuttime"
            type="time"
            className="input tabular"
            value={cutoffTime}
            onChange={(e) => setCutoffTime(e.target.value)}
            disabled={pending}
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="cc-payday">Día de pago (1–30) *</label>
          <input
            id="cc-payday"
            type="number"
            className="input tabular"
            min={1}
            max={30}
            value={paymentDay}
            onChange={(e) => setPaymentDay(e.target.value)}
            disabled={pending}
            required
          />
        </div>
      </div>

      <RateFieldsGroup
        idPrefix="comp"
        title="Tasa de interés compensatorio"
        rate={compRate}
        onChange={setCompRate}
        teaPreview={compTeaPreview}
        disabled={pending}
      />

      <RateFieldsGroup
        idPrefix="late"
        title="Tasa de interés moratorio"
        rate={lateRate}
        onChange={setLateRate}
        teaPreview={lateTeaPreview}
        disabled={pending}
      />

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? 'Guardando…' : 'Guardar condición de crédito'}
        </button>
      </div>
    </form>
  );
}

function RateFieldsGroup({ idPrefix, title, rate, onChange, teaPreview, disabled }) {
  return (
    <div className="panel" style={{ marginTop: 14, padding: 14, background: 'var(--bg-subtle)' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          marginBottom: 10,
          flexWrap: 'wrap',
        }}
      >
        <strong style={{ fontSize: 13 }}>{title}</strong>
        <span className="badge badge-info tabular">
          TEA equivalente: {teaPreview !== null ? formatRatePercent(teaPreview, 6) : '—'}
        </span>
      </div>
      <div className="form-grid">
        <div className="form-field">
          <label htmlFor={`${idPrefix}-type`}>Tipo de tasa</label>
          <select
            id={`${idPrefix}-type`}
            className="select"
            value={rate.type}
            onChange={(e) => onChange({ ...rate, type: e.target.value })}
            disabled={disabled}
          >
            {RATE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor={`${idPrefix}-val`}>Valor (%) *</label>
          <input
            id={`${idPrefix}-val`}
            type="number"
            className="input tabular"
            min="0"
            max="100"
            step="0.0001"
            value={rate.percentValue}
            onChange={(e) => onChange({ ...rate, percentValue: e.target.value })}
            disabled={disabled}
            required
          />
          <span className="field-hint">Ej. 36 equivale a 0.36 en el servidor.</span>
        </div>

        <div className="form-field">
          <label htmlFor={`${idPrefix}-period`}>Período de la tasa</label>
          <select
            id={`${idPrefix}-period`}
            className="select"
            value={rate.period}
            onChange={(e) => onChange({ ...rate, period: e.target.value })}
            disabled={disabled}
          >
            {RATE_PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        {rate.type === 'NOMINAL' && (
          <div className="form-field">
            <label htmlFor={`${idPrefix}-cap`}>Capitalización</label>
            <select
              id={`${idPrefix}-cap`}
              className="select"
              value={rate.capitalization}
              onChange={(e) => onChange({ ...rate, capitalization: e.target.value })}
              disabled={disabled}
            >
              {CAPITALIZATION_PERIODS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}

function ClientAccountForm({ storeId, client, onCreated }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!/^[A-Za-z0-9]{4,50}$/.test(username.trim())) {
      setError('El usuario debe tener entre 4 y 50 letras o números.');
      return;
    }
    if (password.length < 8 || password.length > 100) {
      setError('La contraseña debe tener entre 8 y 100 caracteres.');
      return;
    }

    setPending(true);
    try {
      const res = await accountsApi.createClientAccount(storeId, client.id, {
        username: username.trim(),
        password,
      });
      setCreated(res);
      setUsername('');
      setPassword('');
      onCreated(res);
    } catch (err) {
      setError(err.message || 'No se pudo habilitar la cuenta.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
        Habilita un único usuario de acceso para que este cliente consulte su portal de solo
        lectura.
      </p>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {created && (
        <div className="alert alert-success" role="status">
          Cuenta creada: <strong>{created.username}</strong> (ID #{created.id}).
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="cli-acc-user">Usuario *</label>
            <input
              id="cli-acc-user"
              type="text"
              className="input"
              maxLength={50}
              placeholder="Ej. juanperez"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={pending}
              required
            />
            <span className="field-hint">Entre 4 y 50 letras o números.</span>
          </div>

          <div className="form-field">
            <label htmlFor="cli-acc-pwd">Contraseña inicial *</label>
            <input
              id="cli-acc-pwd"
              type="password"
              className="input"
              minLength={8}
              maxLength={100}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={pending}
              required
            />
            <span className="field-hint">Mínimo 8 caracteres.</span>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Creando cuenta…' : 'Habilitar acceso al portal'}
          </button>
        </div>
      </form>
    </div>
  );
}
