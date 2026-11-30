import { useCallback, useEffect, useMemo, useState } from 'react';
import { clientsApi, productsApi, purchasesApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { PurchaseDetailContent } from '../../components/FinancialDetails.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import { MODALITY_LABELS, PURCHASE_MODALITIES } from '../../lib/enums.js';
import {
  formatDate,
  formatDateTime,
  formatMoney,
  toIsoLocalDateTime,
} from '../../lib/formatters.js';

export function PurchasesView({ storeId }) {
  const [clientIdFilter, setClientIdFilter] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [detailPurchase, setDetailPurchase] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const clientMap = useMemo(() => {
    const map = new Map();
    for (const c of clients) {
      map.set(c.id, [c.name, c.lastName].filter(Boolean).join(' '));
    }
    return map;
  }, [clients]);

  const loadPurchases = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await purchasesApi.list(storeId, {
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
    loadPurchases();
  }, [loadPurchases]);

  useEffect(() => {
    clientsApi
      .list(storeId, { page: 0, size: 100 })
      .then((res) => setClients(res?.content || []))
      .catch(() => {});
  }, [storeId]);

  async function openDetail(purchaseId) {
    setDetailLoading(true);
    setDetailPurchase({ id: purchaseId });
    try {
      const full = await purchasesApi.get(storeId, purchaseId);
      setDetailPurchase(full);
    } catch (err) {
      setError(err.message);
      setDetailPurchase(null);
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
      key: 'purchasedAt',
      label: 'Fecha de compra',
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
          <h1>Compras a crédito</h1>
          <p>
            Registra ventas con la condición vigente del cliente. El motor financiero calcula
            capitalización, método francés y cronograma.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={loadPurchases} disabled={loading}>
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
            <span>Registrar compra</span>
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
          onRetry={loadPurchases}
          pageInfo={data?.page}
          onPageChange={setPage}
          emptyMessage="No hay compras a crédito registradas."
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
              Ver cronograma
            </button>
          )}
        />
      </div>

      {createOpen && (
        <RegisterPurchaseModal
          storeId={storeId}
          clients={clients.filter((c) => c.status === 'ACTIVE')}
          onClose={() => setCreateOpen(false)}
          onCreated={(created) => {
            setCreateOpen(false);
            setNotice(
              `Compra #${created.id} registrada. Capital financiado: ${formatMoney(created.financedAmount, created.currency)}.`,
            );
            setDetailPurchase(created);
            loadPurchases();
          }}
        />
      )}

      {detailPurchase && (
        <Modal
          title={`Detalle de compra #${detailPurchase.id}`}
          onClose={() => setDetailPurchase(null)}
          size="lg"
        >
          {detailLoading ? (
            <div className="empty-state" role="status">
              Cargando cronograma y productos…
            </div>
          ) : (
            <PurchaseDetailContent purchase={detailPurchase} />
          )}
        </Modal>
      )}
    </div>
  );
}

function RegisterPurchaseModal({ storeId, clients, onClose, onCreated }) {
  const [clientId, setClientId] = useState('');
  const [creditLine, setCreditLine] = useState(null);
  const [condition, setCondition] = useState(null);
  const [creditError, setCreditError] = useState('');
  const [loadingCredit, setLoadingCredit] = useState(false);

  const [products, setProducts] = useState([]);
  const [modality, setModality] = useState('INSTALLMENTS');
  const [installmentCount, setInstallmentCount] = useState('3');
  const [purchasedAt, setPurchasedAt] = useState('');
  const [cart, setCart] = useState([{ productId: '', quantity: '1' }]);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    productsApi
      .list(storeId, { status: 'ACTIVE', page: 0, size: 100 })
      .then((res) => setProducts(res?.content || []))
      .catch(() => {});
  }, [storeId]);

  async function handleClientChange(nextClientId) {
    setClientId(nextClientId);
    setCreditLine(null);
    setCondition(null);
    setCreditError('');
    if (!nextClientId) return;

    setLoadingCredit(true);
    try {
      const [line, cond] = await Promise.all([
        clientsApi.getCreditLine(storeId, Number(nextClientId)),
        clientsApi.getActiveCondition(storeId, Number(nextClientId)),
      ]);
      setCreditLine(line);
      setCondition(cond);
      if (Number(installmentCount) > cond.maxInstallmentMonths) {
        setInstallmentCount(String(cond.maxInstallmentMonths));
      }
    } catch (err) {
      setCreditError(err.message || 'El cliente no tiene una condición de crédito vigente.');
    } finally {
      setLoadingCredit(false);
    }
  }

  const compatibleProducts = useMemo(() => {
    return products.filter((p) => {
      if (condition && p.currency !== condition.currency) return false;
      return modality === 'END_OF_MONTH' ? p.endOfMonthAllowed : p.installmentsAllowed;
    });
  }, [products, condition, modality]);

  const productById = useMemo(() => {
    const map = new Map();
    for (const p of products) map.set(String(p.id), p);
    return map;
  }, [products]);

  const estimatedItemsTotal = useMemo(() => {
    return cart.reduce((sum, item) => {
      const product = productById.get(String(item.productId));
      const qty = Number(item.quantity);
      if (!product || Number.isNaN(qty) || qty <= 0) return sum;
      return sum + Number(product.creditPrice) * qty;
    }, 0);
  }, [cart, productById]);

  function updateCartRow(index, patch) {
    setCart((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
  }

  function addCartRow() {
    setCart((prev) => [...prev, { productId: '', quantity: '1' }]);
  }

  function removeCartRow(index) {
    setCart((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!clientId) {
      setError('Selecciona un cliente.');
      return;
    }
    if (!condition) {
      setError('El cliente debe tener una condición de crédito vigente.');
      return;
    }

    const validItems = [];
    for (const row of cart) {
      if (!row.productId) continue;
      const qty = Number(row.quantity);
      if (Number.isNaN(qty) || qty <= 0) {
        setError('Todas las cantidades deben ser mayores a 0.');
        return;
      }
      validItems.push({
        productId: Number(row.productId),
        quantity: Number(qty.toFixed(3)),
      });
    }

    if (validItems.length === 0) {
      setError('Agrega al menos un producto a la compra.');
      return;
    }

    if (modality === 'INSTALLMENTS') {
      const count = Number(installmentCount);
      if (Number.isNaN(count) || count < 1 || count > condition.maxInstallmentMonths) {
        setError(`El número de cuotas debe estar entre 1 y ${condition.maxInstallmentMonths}.`);
        return;
      }
    }

    setPending(true);
    try {
      const payload = {
        clientId: Number(clientId),
        modality,
        ...(modality === 'INSTALLMENTS' ? { installmentCount: Number(installmentCount) } : {}),
        ...(purchasedAt ? { purchasedAt: toIsoLocalDateTime(purchasedAt) } : {}),
        items: validItems,
      };
      const created = await purchasesApi.create(storeId, payload);
      onCreated(created);
    } catch (err) {
      setError(err.message || 'No se pudo registrar la compra.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal title="Registrar compra a crédito" onClose={onClose} size="lg">
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="pur-client">Cliente activo *</label>
            <select
              id="pur-client"
              className="select"
              value={clientId}
              onChange={(e) => handleClientChange(e.target.value)}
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
            <label htmlFor="pur-date">Fecha de compra (opcional)</label>
            <input
              id="pur-date"
              type="datetime-local"
              step="1"
              className="input tabular"
              value={purchasedAt}
              onChange={(e) => setPurchasedAt(e.target.value)}
              disabled={pending}
            />
            <span className="field-hint">Si se omite, el servidor usa la hora actual.</span>
          </div>
        </div>

        {loadingCredit && (
          <div className="alert alert-info" style={{ marginTop: 12 }}>
            Consultando condición y cupo disponible…
          </div>
        )}

        {creditError && (
          <div className="alert alert-warning" style={{ marginTop: 12 }}>
            {creditError}
          </div>
        )}

        {creditLine && condition && (
          <div
            className="panel"
            style={{ marginTop: 12, padding: 12, background: 'var(--bg-subtle)' }}
          >
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 12 }}>
              <span>
                Cupo disponible:{' '}
                <strong className="tabular" style={{ color: 'var(--blue)' }}>
                  {formatMoney(creditLine.availableCredit, creditLine.currency)}
                </strong>
              </span>
              <span>
                Límite:{' '}
                <strong className="tabular">
                  {formatMoney(creditLine.creditLimit, creditLine.currency)}
                </strong>
              </span>
              <span>
                Máximo cuotas: <strong className="tabular">{condition.maxInstallmentMonths}</strong>
              </span>
              <span>
                Corte / Pago:{' '}
                <strong className="tabular">
                  Día {condition.cutoffDay} ({condition.cutoffTime}) / Día {condition.paymentDay}
                </strong>
              </span>
            </div>
          </div>
        )}

        <div className="form-grid-2" style={{ marginTop: 14 }}>
          <div className="form-field">
            <label htmlFor="pur-modality">Modalidad *</label>
            <select
              id="pur-modality"
              className="select"
              value={modality}
              onChange={(e) => setModality(e.target.value)}
              disabled={pending}
            >
              {PURCHASE_MODALITIES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {modality === 'INSTALLMENTS' && (
            <div className="form-field">
              <label htmlFor="pur-count">Número de cuotas *</label>
              <input
                id="pur-count"
                type="number"
                className="input tabular"
                min={1}
                max={condition?.maxInstallmentMonths || 60}
                value={installmentCount}
                onChange={(e) => setInstallmentCount(e.target.value)}
                disabled={pending}
                required
              />
            </div>
          )}
        </div>

        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            <strong style={{ fontSize: 13 }}>Productos de la compra</strong>
            <button type="button" className="btn btn-sm" onClick={addCartRow} disabled={pending}>
              <Icon name="plus" size={13} />
              <span>Agregar ítem</span>
            </button>
          </div>

          {cart.map((row, idx) => {
            const product = productById.get(String(row.productId));
            const lineSubtotal =
              product && Number(row.quantity) > 0
                ? Number(product.creditPrice) * Number(row.quantity)
                : 0;
            return (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) 120px 120px auto',
                  gap: 8,
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <select
                  className="select"
                  aria-label={`Producto ${idx + 1}`}
                  value={row.productId}
                  onChange={(e) => updateCartRow(idx, { productId: e.target.value })}
                  disabled={pending}
                  required
                >
                  <option value="">Selecciona producto compatible</option>
                  {compatibleProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({formatMoney(p.creditPrice, p.currency)} / {p.unitOfMeasure})
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  className="input tabular"
                  aria-label={`Cantidad ${idx + 1}`}
                  min="0.001"
                  step="0.001"
                  value={row.quantity}
                  onChange={(e) => updateCartRow(idx, { quantity: e.target.value })}
                  disabled={pending}
                  required
                />

                <div className="tabular" style={{ textAlign: 'right', fontSize: 13 }}>
                  {product ? formatMoney(lineSubtotal, product.currency) : '—'}
                </div>

                <button
                  type="button"
                  className="btn btn-sm btn-icon"
                  aria-label="Quitar ítem"
                  onClick={() => removeCartRow(idx)}
                  disabled={pending || cart.length <= 1}
                >
                  <Icon name="close" size={13} />
                </button>
              </div>
            );
          })}

          {condition && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: 10,
                fontSize: 13,
              }}
            >
              <span>
                Total referencial de productos (sin interés de gracia):{' '}
                <strong className="tabular">
                  {formatMoney(estimatedItemsTotal, condition.currency)}
                </strong>
              </span>
            </div>
          )}
        </div>

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending || !condition}>
            {pending ? 'Calculando y guardando…' : 'Registrar compra'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
