import { useCallback, useEffect, useState } from 'react';
import { accountsApi, businessTypesApi, storesApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { DetailGrid } from '../../components/DetailGrid.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { formatDateTime } from '../../lib/formatters.js';

export function StoresView() {
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [businessTypes, setBusinessTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [editStore, setEditStore] = useState(null);
  const [selectedStore, setSelectedStore] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [deactivating, setDeactivating] = useState(false);

  const loadStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await storesApi.list({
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
  }, [statusFilter, page]);

  useEffect(() => {
    loadStores();
  }, [loadStores]);

  useEffect(() => {
    businessTypesApi
      .list()
      .then((list) => setBusinessTypes(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, []);

  async function confirmDeactivate() {
    if (!deactivateTarget) return;
    setDeactivating(true);
    setError('');
    try {
      await storesApi.deactivate(deactivateTarget.id);
      setNotice(`Tienda "${deactivateTarget.name}" dada de baja correctamente.`);
      setDeactivateTarget(null);
      await loadStores();
    } catch (err) {
      setError(err.message);
      setDeactivateTarget(null);
    } finally {
      setDeactivating(false);
    }
  }

  const columns = [
    { key: 'id', label: 'ID', tabular: true, render: (r) => `#${r.id}` },
    { key: 'name', label: 'Tienda' },
    {
      key: 'businessType',
      label: 'Giro',
      sortValue: (r) => r.businessType?.name || '',
      render: (r) => r.businessType?.name || '—',
    },
    { key: 'ruc', label: 'RUC', tabular: true },
    { key: 'phone', label: 'Teléfono', tabular: true, render: (r) => r.phone || '—' },
    { key: 'email', label: 'Correo', render: (r) => r.email || '—' },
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
          <h1>Tiendas y administradores</h1>
          <p>Alta, edición, baja lógica y cuentas administrativas de los comercios.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={loadStores} disabled={loading}>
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
            <span>Nueva tienda</span>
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
          onRetry={loadStores}
          pageInfo={data?.page}
          onPageChange={setPage}
          searchPlaceholder="Filtrar en página por nombre o RUC…"
          searchableFields={['name', 'legalName', 'ruc', 'email', (r) => r.businessType?.name]}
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
              <option value="ACTIVE">Activas</option>
              <option value="INACTIVE">Inactivas</option>
            </select>
          }
          actions={(row) => (
            <>
              <button
                type="button"
                className="btn btn-sm btn-soft"
                onClick={() => setSelectedStore(row)}
              >
                Detalle y cuentas
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setEditStore(row)}>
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
        <StoreFormModal
          businessTypes={businessTypes}
          onClose={() => setCreateOpen(false)}
          onSaved={(saved) => {
            setCreateOpen(false);
            setNotice(`Tienda "${saved.name}" registrada con ID #${saved.id}.`);
            loadStores();
          }}
        />
      )}

      {editStore && (
        <StoreFormModal
          store={editStore}
          businessTypes={businessTypes}
          onClose={() => setEditStore(null)}
          onSaved={(saved) => {
            setEditStore(null);
            setNotice(`Datos de "${saved.name}" actualizados.`);
            loadStores();
          }}
        />
      )}

      {selectedStore && (
        <StoreDetailModal store={selectedStore} onClose={() => setSelectedStore(null)} />
      )}

      {deactivateTarget && (
        <Modal
          title="Confirmar baja lógica de tienda"
          onClose={() => !deactivating && setDeactivateTarget(null)}
        >
          <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
            ¿Dar de baja la tienda <strong>{deactivateTarget.name}</strong> (RUC{' '}
            <span className="tabular">{deactivateTarget.ruc}</span>)? Sus usuarios dejarán de poder
            iniciar sesión. Si la tienda tiene cuotas pendientes de cobro, la operación será
            rechazada.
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

function StoreFormModal({ store, businessTypes, onClose, onSaved }) {
  const isEdit = Boolean(store);
  const [businessTypeId, setBusinessTypeId] = useState(
    store?.businessType?.id ? String(store.businessType.id) : '',
  );
  const [name, setName] = useState(store?.name || '');
  const [legalName, setLegalName] = useState(store?.legalName || '');
  const [ruc, setRuc] = useState(store?.ruc || '');
  const [address, setAddress] = useState(store?.address || '');
  const [phone, setPhone] = useState(store?.phone || '');
  const [email, setEmail] = useState(store?.email || '');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!businessTypeId) {
      setError('Selecciona el giro de negocio.');
      return;
    }
    if (!name.trim()) {
      setError('El nombre comercial es obligatorio.');
      return;
    }
    if (!isEdit && !/^\d{11}$/.test(ruc.trim())) {
      setError('El RUC debe tener exactamente 11 dígitos numéricos.');
      return;
    }
    if (!isEdit) {
      if (!/^[A-Za-z0-9]{4,50}$/.test(adminUsername.trim())) {
        setError('El usuario del administrador debe tener entre 4 y 50 letras o números.');
        return;
      }
      if (adminPassword.length < 8 || adminPassword.length > 100) {
        setError('La contraseña inicial debe tener entre 8 y 100 caracteres.');
        return;
      }
    }

    setPending(true);
    try {
      const common = {
        businessTypeId: Number(businessTypeId),
        name: name.trim(),
        legalName: legalName.trim() || null,
        address: address.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
      };
      const saved = isEdit
        ? await storesApi.update(store.id, common)
        : await storesApi.create({
            ...common,
            ruc: ruc.trim(),
            admin: { username: adminUsername.trim(), password: adminPassword },
          });
      onSaved(saved);
    } catch (err) {
      setError(err.message || 'No se pudo guardar la tienda.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      title={isEdit ? `Editar tienda #${store.id}` : 'Registrar nueva tienda'}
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
            <label htmlFor="store-bt">Giro de negocio *</label>
            <select
              id="store-bt"
              className="select"
              value={businessTypeId}
              onChange={(e) => setBusinessTypeId(e.target.value)}
              disabled={pending}
              required
            >
              <option value="">Selecciona un giro</option>
              {businessTypes.map((bt) => (
                <option key={bt.id} value={bt.id}>
                  {bt.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="store-ruc">RUC (11 dígitos) *</label>
            <input
              id="store-ruc"
              type="text"
              className="input tabular"
              maxLength={11}
              value={ruc}
              onChange={(e) => setRuc(e.target.value)}
              disabled={pending || isEdit}
              placeholder="20123456789"
              required
            />
            {isEdit && <span className="field-hint">El RUC no puede modificarse.</span>}
          </div>

          <div className="form-field">
            <label htmlFor="store-name">Nombre comercial *</label>
            <input
              id="store-name"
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
            <label htmlFor="store-legal">Razón social</label>
            <input
              id="store-legal"
              type="text"
              className="input"
              maxLength={150}
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="form-field">
            <label htmlFor="store-phone">Teléfono</label>
            <input
              id="store-phone"
              type="tel"
              className="input"
              maxLength={20}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="form-field">
            <label htmlFor="store-email">Correo electrónico</label>
            <input
              id="store-email"
              type="email"
              className="input"
              maxLength={100}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={pending}
            />
          </div>

          <div className="form-field full">
            <label htmlFor="store-address">Dirección</label>
            <input
              id="store-address"
              type="text"
              className="input"
              maxLength={200}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              disabled={pending}
            />
          </div>

          {!isEdit && (
            <>
              <div className="form-section-title">Administrador inicial de la tienda</div>
              <div className="form-field">
                <label htmlFor="admin-username">Usuario *</label>
                <input
                  id="admin-username"
                  type="text"
                  className="input"
                  maxLength={50}
                  value={adminUsername}
                  onChange={(e) => setAdminUsername(e.target.value)}
                  disabled={pending}
                  placeholder="bodegaperez"
                  required
                />
                <span className="field-hint">Entre 4 y 50 letras o números.</span>
              </div>

              <div className="form-field">
                <label htmlFor="admin-password">Contraseña inicial *</label>
                <input
                  id="admin-password"
                  type="password"
                  className="input"
                  minLength={8}
                  maxLength={100}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  disabled={pending}
                  required
                />
                <span className="field-hint">Mínimo 8 caracteres.</span>
              </div>
            </>
          )}
        </div>

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Registrar tienda'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function StoreDetailModal({ store, onClose }) {
  const [accounts, setAccounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await accountsApi.list(store.id, { page: 0, size: 50 });
      setAccounts(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [store.id]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  async function handleUnblock(acc) {
    setActionBusy(true);
    setError('');
    try {
      await accountsApi.unblock(store.id, acc.id);
      setNotice(`Cuenta "${acc.username}" desbloqueada.`);
      await loadAccounts();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleDeactivate(acc) {
    setActionBusy(true);
    setError('');
    try {
      await accountsApi.deactivate(store.id, acc.id);
      setNotice(`Cuenta "${acc.username}" dada de baja.`);
      await loadAccounts();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionBusy(false);
    }
  }

  async function submitResetPassword(e) {
    e.preventDefault();
    if (!resetTarget) return;
    if (newPassword.length < 8 || newPassword.length > 100) {
      setError('La contraseña debe tener entre 8 y 100 caracteres.');
      return;
    }
    setActionBusy(true);
    setError('');
    try {
      await accountsApi.resetPassword(store.id, resetTarget.id, newPassword);
      setNotice(`Contraseña restablecida para "${resetTarget.username}".`);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setActionBusy(false);
    }
  }

  return (
    <Modal title={`Tienda #${store.id} · ${store.name}`} onClose={onClose} size="lg">
      <DetailGrid
        items={[
          { label: 'Giro', value: store.businessType?.name },
          { label: 'RUC', value: store.ruc, tabular: true },
          { label: 'Razón social', value: store.legalName || '—' },
          { label: 'Estado', value: <StatusBadge status={store.status} /> },
          { label: 'Teléfono', value: store.phone || '—', tabular: true },
          { label: 'Correo', value: store.email || '—' },
          { label: 'Dirección', value: store.address || '—' },
        ]}
      />

      <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
        <h3 style={{ margin: '0 0 12px', fontSize: 14, color: 'var(--text-strong)' }}>
          Cuentas de administradores de la tienda
        </h3>

        {notice && (
          <div className="alert alert-success" role="status">
            {notice}
          </div>
        )}
        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        {resetTarget && (
          <form
            onSubmit={submitResetPassword}
            className="panel"
            style={{ padding: 14, marginBottom: 14, background: 'var(--bg-subtle)' }}
          >
            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="reset-admin-pwd">
                  Nueva contraseña para <strong>{resetTarget.username}</strong>
                </label>
                <input
                  id="reset-admin-pwd"
                  type="password"
                  className="input"
                  minLength={8}
                  maxLength={100}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={actionBusy}
                  required
                />
              </div>
              <div
                className="form-field"
                style={{
                  justifyContent: 'flex-end',
                  flexDirection: 'row',
                  alignItems: 'flex-end',
                  gap: 8,
                }}
              >
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setResetTarget(null);
                    setNewPassword('');
                  }}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-sm btn-primary" disabled={actionBusy}>
                  Confirmar
                </button>
              </div>
            </div>
          </form>
        )}

        <DataTable
          rows={accounts?.content || []}
          loading={loading}
          emptyMessage="No hay cuentas registradas para esta tienda."
          columns={[
            { key: 'id', label: 'ID', tabular: true, render: (r) => `#${r.id}` },
            { key: 'username', label: 'Usuario' },
            { key: 'status', label: 'Estado', render: (r) => <StatusBadge status={r.status} /> },
            { key: 'failedAttempts', label: 'Intentos fallidos', align: 'right', tabular: true },
            {
              key: 'lastAccess',
              label: 'Último acceso',
              tabular: true,
              render: (r) => formatDateTime(r.lastAccess),
            },
          ]}
          actions={(acc) => (
            <>
              {acc.status === 'BLOCKED' && (
                <button
                  type="button"
                  className="btn btn-sm btn-soft"
                  disabled={actionBusy}
                  onClick={() => handleUnblock(acc)}
                >
                  Desbloquear
                </button>
              )}
              {acc.status !== 'INACTIVE' && (
                <>
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={actionBusy}
                    onClick={() => {
                      setResetTarget(acc);
                      setNewPassword('');
                    }}
                  >
                    Restablecer clave
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    disabled={actionBusy}
                    onClick={() => handleDeactivate(acc)}
                  >
                    Dar de baja
                  </button>
                </>
              )}
            </>
          )}
        />
      </div>
    </Modal>
  );
}
