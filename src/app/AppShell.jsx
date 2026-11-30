import { useState } from 'react';
import { Icon } from '../components/Icon.jsx';
import { PasswordDialog } from '../components/PasswordDialog.jsx';
import { USER_ROLES } from '../lib/enums.js';

export function AppShell({
  user,
  navItems,
  activeKey,
  onNavigate,
  onSignOut,
  theme,
  onToggleTheme,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [passwordModal, setPasswordModal] = useState(false);
  const [globalNotice, setGlobalNotice] = useState('');

  const activeItem = navItems.find((item) => item.key === activeKey) || navItems[0];
  const roleLabel = USER_ROLES[user.role] || user.role;
  const contextDetail =
    user.role === 'SYSTEM_ADMIN'
      ? 'Administración global'
      : user.storeName
        ? `${user.storeName} (ID ${user.storeId})`
        : `Tienda #${user.storeId}`;

  return (
    <div className="workspace-shell">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`workspace-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">
            <Icon name="store" size={18} />
          </span>
          <div>
            <span className="brand-title">CrediFlow</span>
            <span className="brand-subtitle">Crédito comercial</span>
          </div>
        </div>

        <div className="sidebar-context">
          <span className="context-role">{roleLabel}</span>
          <span className="context-detail" title={contextDetail}>
            {contextDetail}
          </span>
        </div>

        <nav className="sidebar-nav" aria-label="Navegación principal">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`nav-item ${item.key === activeKey ? 'active' : ''}`}
              aria-current={item.key === activeKey ? 'page' : undefined}
              onClick={() => {
                onNavigate(item.key);
                setSidebarOpen(false);
              }}
            >
              <Icon name={item.icon} size={16} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <strong>{user.username}</strong>
            <span className="tabular">
              Usuario #{user.id}
              {user.clientId ? ` · Cliente #${user.clientId}` : ''}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ justifyContent: 'flex-start' }}
            onClick={() => setPasswordModal(true)}
          >
            <Icon name="key" size={14} />
            <span>Cambiar contraseña</span>
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ justifyContent: 'flex-start' }}
            onClick={onSignOut}
          >
            <Icon name="logout" size={14} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <div className="workspace-content">
        <header className="workspace-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-sm btn-icon mobile-menu-btn"
              aria-label="Abrir menú"
              onClick={() => setSidebarOpen(true)}
            >
              <Icon name="menu" size={16} />
            </button>
            <div className="topbar-breadcrumb">
              <span>CrediFlow</span>
              <span>/</span>
              <strong>{activeItem?.label}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={14} />
              <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
            </button>
          </div>
        </header>

        <main className="workspace-main">
          {globalNotice && (
            <div className="alert alert-success" role="status">
              <span>{globalNotice}</span>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setGlobalNotice('')}
              >
                Cerrar
              </button>
            </div>
          )}
          {children}
        </main>
      </div>

      {passwordModal && (
        <PasswordDialog
          onClose={() => setPasswordModal(false)}
          onChanged={(msg) => setGlobalNotice(msg)}
        />
      )}
    </div>
  );
}
