import { useState } from 'react';
import { authApi } from '../api/services.js';
import { Modal } from './Modal.jsx';

export function PasswordDialog({ onClose, onChanged }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!currentPassword) {
      setError('Ingresa tu contraseña actual.');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 100) {
      setError('La nueva contraseña debe tener entre 8 y 100 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('La confirmación de la nueva contraseña no coincide.');
      return;
    }

    setPending(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      onChanged('Tu contraseña se actualizó correctamente.');
      onClose();
    } catch (err) {
      setError(err.message || 'No se pudo actualizar la contraseña.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal title="Cambiar contraseña" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="alert alert-info">
          Por seguridad, si ingresas una contraseña actual incorrecta 5 veces seguidas la cuenta se
          bloqueará automáticamente.
        </div>

        {error && (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        )}

        <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
          <div className="form-field">
            <label htmlFor="pwd-current">Contraseña actual</label>
            <input
              id="pwd-current"
              type="password"
              className="input"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={pending}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="pwd-new">Nueva contraseña</label>
            <input
              id="pwd-new"
              type="password"
              className="input"
              autoComplete="new-password"
              minLength={8}
              maxLength={100}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={pending}
              required
            />
            <span className="field-hint">Entre 8 y 100 caracteres, distinta a la actual.</span>
          </div>

          <div className="form-field">
            <label htmlFor="pwd-confirm">Confirmar nueva contraseña</label>
            <input
              id="pwd-confirm"
              type="password"
              className="input"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={pending}
              required
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Guardando…' : 'Actualizar contraseña'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
