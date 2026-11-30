import { useRef, useState } from 'react';
import { authApi } from '../../api/services.js';
import { Icon } from '../../components/Icon.jsx';
import { Modal } from '../../components/Modal.jsx';

export function LoginPage({ onSignedIn, notice, theme, onToggleTheme }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const usernameRef = useRef(null);
  const passwordRef = useRef(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const trimmed = username.trim();
    if (!trimmed || trimmed.length > 50) {
      setError('Ingresa un usuario válido (máximo 50 caracteres).');
      usernameRef.current?.focus();
      return;
    }
    if (!password) {
      setError('Ingresa tu contraseña.');
      passwordRef.current?.focus();
      return;
    }

    setPending(true);
    try {
      const session = await authApi.login({ username: trimmed, password });
      setPassword('');
      onSignedIn(session);
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="auth-shell">
      <header className="auth-header">
        <div className="auth-header-brand">
          <span className="brand-mark">
            <Icon name="store" size={18} />
          </span>
          <div>
            <span className="brand-title">CrediFlow</span>
            <span className="brand-subtitle">Gestión de crédito comercial</span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={14} />
          <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
        </button>
      </header>

      <main className="auth-main">
        <section className="auth-card" aria-labelledby="login-heading">
          <div className="auth-card-header">
            <span className="auth-card-eyebrow">Acceso institucional</span>
            <h1 id="login-heading">Iniciar sesión</h1>
            <p>Ingresa con tus credenciales asignadas según tu rol en la plataforma.</p>
          </div>

          {notice && (
            <div className="alert alert-info" role="status">
              {notice}
            </div>
          )}

          {error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
              <div className="form-field">
                <label htmlFor="login-username">Usuario</label>
                <input
                  ref={usernameRef}
                  id="login-username"
                  type="text"
                  className="input"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck="false"
                  maxLength={50}
                  placeholder="Ej. bodegaperez"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={pending}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="login-password">Contraseña</label>
                <div className="input-with-action">
                  <input
                    ref={passwordRef}
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    maxLength={100}
                    placeholder="Ingresa tu contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={pending}
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    <Icon name={showPassword ? 'eyeOff' : 'eye'} size={15} />
                  </button>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 18 }}>
              <button type="submit" className="btn btn-primary btn-block" disabled={pending}>
                {pending ? (
                  <>
                    <span className="spinner" />
                    <span>Verificando…</span>
                  </>
                ) : (
                  'Iniciar sesión'
                )}
              </button>
            </div>
          </form>

          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
              color: 'var(--text-muted)',
            }}
          >
            <span>La cuenta se bloquea tras 5 intentos fallidos.</span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setHelpOpen(true)}
            >
              <Icon name="help" size={13} />
              <span>Ayuda</span>
            </button>
          </div>
        </section>
      </main>

      <footer className="auth-footer">
        <span>CrediFlow · Finanzas e Ingeniería Económica</span>
        <span>Convención 30/360 · API v1</span>
      </footer>

      {helpOpen && (
        <Modal title="Acceso y recuperación de cuentas" onClose={() => setHelpOpen(false)}>
          <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
            En CrediFlow no existe registro público. Las cuentas son habilitadas por un
            administrador:
          </p>
          <ul style={{ paddingLeft: 18, margin: '10px 0 0', color: 'var(--text-secondary)' }}>
            <li>
              <strong>Administradores de tienda:</strong> gestionados por el administrador del
              sistema.
            </li>
            <li>
              <strong>Clientes:</strong> habilitados y desbloqueados por su tienda correspondiente.
            </li>
            <li>
              Si tu cuenta fue bloqueada tras 5 intentos fallidos, solicita el desbloqueo o el
              restablecimiento de contraseña a tu administrador.
            </li>
          </ul>
          <div className="form-actions">
            <button type="button" className="btn btn-primary" onClick={() => setHelpOpen(false)}>
              Entendido
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
