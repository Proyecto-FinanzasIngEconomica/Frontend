import { useCallback, useEffect, useState } from 'react';
import { accountsApi } from '../../api/services.js';
import { DataTable } from '../../components/DataTable.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { formatDateTime } from '../../lib/formatters.js';

export function AccountsView({ storeId }) {
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await accountsApi.list(storeId, { page, size: 20 });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [storeId, page]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  async function handleUnblock(acc) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await accountsApi.unblock(storeId, acc.id);
      setNotice(`Cuenta "${acc.username}" desbloqueada.`);
      await loadAccounts();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeactivate(acc) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await accountsApi.deactivate(storeId, acc.id);
      setNotice(`Cuenta "${acc.username}" dada de baja.`);
      await loadAccounts();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitReset(e) {
    e.preventDefault();
    if (!resetTarget) return;
    if (newPassword.length < 8 || newPassword.length > 100) {
      setError('La contraseña debe tener entre 8 y 100 caracteres.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await accountsApi.resetPassword(storeId, resetTarget.id, newPassword);
      setNotice(`Contraseña restablecida para "${resetTarget.username}".`);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const columns = [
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
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Cuentas de acceso de clientes</h1>
          <p>
            Gestiona desbloqueos, restablecimiento de contraseñas y bajas de cuentas de tus
            clientes. Para crear una cuenta nueva, abre el detalle del cliente en la sección
            Clientes.
          </p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn" onClick={loadAccounts} disabled={loading}>
            <Icon name="refresh" size={14} />
            <span>Actualizar</span>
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
          onRetry={loadAccounts}
          pageInfo={data?.page}
          onPageChange={setPage}
          searchPlaceholder="Buscar por usuario…"
          searchableFields={['username']}
          emptyMessage="Aún no hay cuentas de clientes habilitadas."
          actions={(acc) => (
            <>
              {acc.status === 'BLOCKED' && (
                <button
                  type="button"
                  className="btn btn-sm btn-soft"
                  disabled={busy}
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
                    disabled={busy}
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
                    disabled={busy}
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

      {resetTarget && (
        <Modal
          title={`Restablecer contraseña · ${resetTarget.username}`}
          onClose={() => !busy && setResetTarget(null)}
        >
          <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
            Esta acción actualiza la contraseña de acceso. Si la cuenta está bloqueada, debes
            desbloquearla por separado.
          </p>
          <form onSubmit={submitReset}>
            <div className="form-field">
              <label htmlFor="client-reset-pwd">Nueva contraseña *</label>
              <input
                id="client-reset-pwd"
                type="password"
                className="input"
                minLength={8}
                maxLength={100}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={busy}
                required
              />
              <span className="field-hint">Entre 8 y 100 caracteres.</span>
            </div>
            <div className="form-actions">
              <button
                type="button"
                className="btn"
                onClick={() => setResetTarget(null)}
                disabled={busy}
              >
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? 'Guardando…' : 'Guardar contraseña'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
