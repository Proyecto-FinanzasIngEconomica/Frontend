import { useCallback, useEffect, useState } from 'react';
import { productsApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { CURRENCIES } from '../../lib/enums.js';
import { formatMoney } from '../../lib/formatters.js';

export function ProductsView({ storeId }) {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivating, setDeactivating] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await productsApi.list(storeId, {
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
    loadProducts();
  }, [loadProducts]);

  async function confirmDeactivate() {
    if (!deactivateTarget) return;
    setDeactivating(true);
    setError('');
    try {
      await productsApi.deactivate(storeId, deactivateTarget.id);
      setNotice(`Producto "${deactivateTarget.name}" dado de baja.`);
      setDeactivateTarget(null);
      await loadProducts();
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
      key: 'name',
      label: 'Producto / servicio',
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {r.imageUrl ? <img className="thumb-img" src={r.imageUrl} alt="" /> : null}
          <div>
            <div style={{ fontWeight: 500 }}>{r.name}</div>
            {(r.brand || r.supplier) && (
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {[r.brand, r.supplier].filter(Boolean).join(' · ')}
              </div>
            )}
          </div>
        </div>
      ),
    },
    { key: 'unitOfMeasure', label: 'Unidad' },
    {
      key: 'cashPrice',
      label: 'Contado',
      align: 'right',
      tabular: true,
      render: (r) => formatMoney(r.cashPrice, r.currency),
    },
    {
      key: 'creditPrice',
      label: 'Crédito',
      align: 'right',
      tabular: true,
      render: (r) => formatMoney(r.creditPrice, r.currency),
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
      key: 'status',
      label: 'Estado',
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Catálogo de productos y servicios</h1>
          <p>Las compras a crédito utilizan el precio a crédito vigente al momento de la venta.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={loadProducts} disabled={loading}>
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
            <span>Nuevo producto</span>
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
          onRetry={loadProducts}
          pageInfo={data?.page}
          onPageChange={setPage}
          searchPlaceholder="Buscar por nombre, marca o proveedor…"
          searchableFields={['name', 'description', 'brand', 'supplier']}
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
              <button type="button" className="btn btn-sm" onClick={() => setEditProduct(row)}>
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
        <ProductFormModal
          storeId={storeId}
          onClose={() => setCreateOpen(false)}
          onSaved={(saved) => {
            setCreateOpen(false);
            setNotice(`Producto "${saved.name}" registrado con ID #${saved.id}.`);
            loadProducts();
          }}
        />
      )}

      {editProduct && (
        <ProductFormModal
          storeId={storeId}
          product={editProduct}
          onClose={() => setEditProduct(null)}
          onSaved={(saved) => {
            setEditProduct(null);
            setNotice(`Producto "${saved.name}" actualizado.`);
            loadProducts();
          }}
        />
      )}

      {deactivateTarget && (
        <Modal
          title="Confirmar baja lógica de producto"
          onClose={() => !deactivating && setDeactivateTarget(null)}
        >
          <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
            ¿Dar de baja <strong>{deactivateTarget.name}</strong>? Dejará de poder venderse en
            nuevas compras, conservándose en el historial de compras anteriores.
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

function ProductFormModal({ storeId, product, onClose, onSaved }) {
  const isEdit = Boolean(product);
  const [name, setName] = useState(product?.name || '');
  const [description, setDescription] = useState(product?.description || '');
  const [supplier, setSupplier] = useState(product?.supplier || '');
  const [brand, setBrand] = useState(product?.brand || '');
  const [unitOfMeasure, setUnitOfMeasure] = useState(product?.unitOfMeasure || '');
  const [imageUrl, setImageUrl] = useState(product?.imageUrl || '');
  const [cashPrice, setCashPrice] = useState(
    product?.cashPrice !== undefined ? String(product.cashPrice) : '',
  );
  const [creditPrice, setCreditPrice] = useState(
    product?.creditPrice !== undefined ? String(product.creditPrice) : '',
  );
  const [currency, setCurrency] = useState(product?.currency || 'PEN');
  const [endOfMonthAllowed, setEndOfMonthAllowed] = useState(
    product ? Boolean(product.endOfMonthAllowed) : true,
  );
  const [installmentsAllowed, setInstallmentsAllowed] = useState(
    product ? Boolean(product.installmentsAllowed) : true,
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('El nombre del producto es obligatorio.');
      return;
    }
    if (!unitOfMeasure.trim()) {
      setError('La unidad de medida es obligatoria.');
      return;
    }
    if (!endOfMonthAllowed && !installmentsAllowed) {
      setError('Debes habilitar al menos una modalidad (fin de mes o cuotas).');
      return;
    }
    const cleanUrl = imageUrl.trim();
    if (cleanUrl && !/^https?:\/\/.+/i.test(cleanUrl)) {
      setError('La URL de imagen debe comenzar con http:// o https://.');
      return;
    }
    const cash = Number(cashPrice);
    const credit = Number(creditPrice);
    if (Number.isNaN(cash) || cash < 0 || Number.isNaN(credit) || credit < 0) {
      setError('Los precios deben ser montos válidos mayores o iguales a 0.');
      return;
    }

    setPending(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        supplier: supplier.trim() || null,
        brand: brand.trim() || null,
        unitOfMeasure: unitOfMeasure.trim(),
        imageUrl: cleanUrl || null,
        cashPrice: Number(cash.toFixed(2)),
        creditPrice: Number(credit.toFixed(2)),
        currency,
        endOfMonthAllowed,
        installmentsAllowed,
      };
      const saved = isEdit
        ? await productsApi.update(storeId, product.id, payload)
        : await productsApi.create(storeId, payload);
      onSaved(saved);
    } catch (err) {
      setError(err.message || 'No se pudo guardar el producto.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      title={isEdit ? `Editar producto #${product.id}` : 'Registrar producto'}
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
            <label htmlFor="prod-name">Nombre *</label>
            <input
              id="prod-name"
              type="text"
              className="input"
              maxLength={150}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={pending}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="prod-uom">Unidad de medida *</label>
            <input
              id="prod-uom"
              type="text"
              className="input"
              maxLength={30}
              placeholder="Ej. kg, unidad, litro"
              value={unitOfMeasure}
              onChange={(e) => setUnitOfMeasure(e.target.value)}
              disabled={pending}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="prod-brand">Marca</label>
            <input
              id="prod-brand"
              type="text"
              className="input"
              maxLength={100}
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="form-field">
            <label htmlFor="prod-supplier">Proveedor</label>
            <input
              id="prod-supplier"
              type="text"
              className="input"
              maxLength={100}
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="form-field">
            <label htmlFor="prod-currency">Moneda *</label>
            <select
              id="prod-currency"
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
            <label htmlFor="prod-image">URL de imagen (HTTP/HTTPS)</label>
            <input
              id="prod-image"
              type="url"
              className="input"
              maxLength={255}
              placeholder="https://..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="form-field">
            <label htmlFor="prod-cash">Precio al contado *</label>
            <input
              id="prod-cash"
              type="number"
              className="input tabular"
              min="0"
              step="0.01"
              value={cashPrice}
              onChange={(e) => setCashPrice(e.target.value)}
              disabled={pending}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="prod-credit">Precio a crédito *</label>
            <input
              id="prod-credit"
              type="number"
              className="input tabular"
              min="0"
              step="0.01"
              value={creditPrice}
              onChange={(e) => setCreditPrice(e.target.value)}
              disabled={pending}
              required
            />
          </div>

          <div className="form-field full">
            <label htmlFor="prod-desc">Descripción</label>
            <textarea
              id="prod-desc"
              className="textarea"
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="form-field full">
            <span className="field-label">Modalidades de crédito permitidas *</span>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={endOfMonthAllowed}
                onChange={(e) => setEndOfMonthAllowed(e.target.checked)}
                disabled={pending}
              />
              <span>Pago único a fin de mes (`END_OF_MONTH`)</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={installmentsAllowed}
                onChange={(e) => setInstallmentsAllowed(e.target.checked)}
                disabled={pending}
              />
              <span>Financiamiento en cuotas (`INSTALLMENTS`)</span>
            </label>
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Registrar producto'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
