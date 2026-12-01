import { useCallback, useEffect, useRef, useState } from 'react';
import { portalApi } from '../../api/services.js';
import { Modal } from '../../components/Modal.jsx';
import { DataTable } from '../../components/DataTable.jsx';
import { Icon } from '../../components/Icon.jsx';
import { formatMoney } from '../../lib/formatters.js';

function ProductImage({ product }) {
  const [failed, setFailed] = useState(false);
  if (!product.imageUrl || failed) {
    return (
      <span role="img" aria-label="Sin imagen del producto">
        <Icon name="box" size={32} />
      </span>
    );
  }
  return (
    <img
      className="thumb-img"
      src={product.imageUrl}
      alt={product.name}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

function PurchaseDialog({ product, onClose, onPurchased }) {
  const [quantity, setQuantity] = useState('1');
  const [modality, setModality] = useState(
    product.endOfMonthAllowed ? 'END_OF_MONTH' : 'INSTALLMENTS',
  );
  const [count, setCount] = useState('1');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError('');
    try {
      const purchase = await portalApi.buy({
        productId: product.id,
        quantity: Number(quantity),
        modality,
        installmentCount: Number(count),
      });
      onPurchased(purchase);
    } catch (err) {
      setError(err.message);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <Modal
      title={'Comprar ' + product.name}
      onClose={() => {
        if (!submitting.current) onClose();
      }}
    >
      <form onSubmit={submit}>
        <fieldset disabled={pending}>
          <label>
            Cantidad ({product.unitOfMeasure}){' '}
            <input
              type="number"
              required
              min="0.001"
              max="999999999.999"
              step="0.001"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </label>
          <label>
            Modalidad{' '}
            <select value={modality} onChange={(e) => setModality(e.target.value)}>
              {product.endOfMonthAllowed && <option value="END_OF_MONTH">Fin de mes</option>}
              {product.installmentsAllowed && <option value="INSTALLMENTS">Cuotas</option>}
            </select>
          </label>
          {modality === 'INSTALLMENTS' && (
            <label>
              Número de cuotas{' '}
              <input
                type="number"
                required
                min="1"
                max="60"
                value={count}
                onChange={(e) => setCount(e.target.value)}
              />
            </label>
          )}
        </fieldset>
        <p>
          Subtotal antes de intereses:{' '}
          {formatMoney(product.creditPrice * Number(quantity), product.currency)}
        </p>
        {error && <p role="alert">{error}</p>}
        <button className="btn btn-primary" disabled={pending}>
          {pending ? 'Registrando…' : 'Confirmar compra a crédito'}
        </button>
      </form>
    </Modal>
  );
}

export function ClientCatalogView({ showPurchaseAction = false } = {}) {
  const [product, setProduct] = useState(null);
  const [receipt, setReceipt] = useState(null);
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
          <ProductImage key={r.imageUrl} product={r} />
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
    { key: 'stock', label: 'Stock', tabular: true, render: (r) => r.stock ?? 'Sin información' },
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
    {
      key: 'buy',
      label: 'Compra',
      sortable: false,
      render: (r) => (
        <button
          className="btn"
          disabled={!r.endOfMonthAllowed && !r.installmentsAllowed}
          onClick={() => {
            setReceipt(null);
            setProduct(r);
          }}
        >
          Comprar
        </button>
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

      {receipt && (
        <p role="status">
          Compra #{receipt.id} registrada. Total a pagar:{' '}
          {formatMoney(receipt.totalToPay, receipt.currency)}. Consulta el detalle en Mis compras.
        </p>
      )}
      {product && (
        <PurchaseDialog
          product={product}
          onClose={() => setProduct(null)}
          onPurchased={(purchase) => {
            setReceipt(purchase);
            setProduct(null);
          }}
        />
      )}
      <div className="panel">
        <DataTable
          columns={showPurchaseAction ? columns : columns.filter(({ key }) => key !== 'buy')}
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
