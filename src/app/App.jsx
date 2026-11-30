import { useCallback, useEffect, useState } from 'react';
import { authApi, setUnauthorizedListener } from '../api/services.js';
import { LoginPage } from '../features/auth/LoginPage.jsx';
import { ClientCatalogView } from '../features/portal/ClientCatalogView.jsx';
import { ClientOverviewView } from '../features/portal/ClientOverviewView.jsx';
import { ClientPaymentsView } from '../features/portal/ClientPaymentsView.jsx';
import { ClientPurchasesView } from '../features/portal/ClientPurchasesView.jsx';
import { ClientStatementsView } from '../features/portal/ClientStatementsView.jsx';
import { AccountsView } from '../features/store/AccountsView.jsx';
import { ClientsView } from '../features/store/ClientsView.jsx';
import { PaymentsView } from '../features/store/PaymentsView.jsx';
import { ProductsView } from '../features/store/ProductsView.jsx';
import { PurchasesView } from '../features/store/PurchasesView.jsx';
import { StatementsView } from '../features/store/StatementsView.jsx';
import { StoreInfoView } from '../features/store/StoreInfoView.jsx';
import { AuditView } from '../features/system/AuditView.jsx';
import { StoresView } from '../features/system/StoresView.jsx';
import { AppShell } from './AppShell.jsx';

const NAV_BY_ROLE = {
  SYSTEM_ADMIN: [
    { key: 'stores', label: 'Tiendas', icon: 'store' },
    { key: 'audit', label: 'Auditoría', icon: 'activity' },
  ],
  STORE_ADMIN: [
    { key: 'store', label: 'Mi tienda', icon: 'store' },
    { key: 'products', label: 'Productos', icon: 'box' },
    { key: 'clients', label: 'Clientes', icon: 'users' },
    { key: 'accounts', label: 'Cuentas', icon: 'shield' },
    { key: 'purchases', label: 'Compras', icon: 'cart' },
    { key: 'statements', label: 'Estados de cuenta', icon: 'file' },
    { key: 'payments', label: 'Pagos', icon: 'wallet' },
  ],
  CLIENT: [
    { key: 'overview', label: 'Resumen y crédito', icon: 'wallet' },
    { key: 'catalog', label: 'Catálogo', icon: 'box' },
    { key: 'purchases', label: 'Mis compras', icon: 'cart' },
    { key: 'statements', label: 'Estados de cuenta', icon: 'file' },
    { key: 'payments', label: 'Mis pagos', icon: 'activity' },
  ],
};

function readInitialTheme() {
  try {
    return window.localStorage.getItem('crediflow.theme') === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function App() {
  const [session, setSession] = useState(null);
  const [activeKey, setActiveKey] = useState('');
  const [notice, setNotice] = useState('');
  const [theme, setTheme] = useState(readInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('crediflow.theme', theme);
    } catch {
      // Ignorar si el almacenamiento local no está disponible.
    }
  }, [theme]);

  const endSession = useCallback((message = '') => {
    authApi.logout();
    setSession(null);
    setActiveKey('');
    setNotice(message);
  }, []);

  useEffect(() => {
    setUnauthorizedListener((msg) => {
      endSession(msg || 'Tu sesión venció o fue deshabilitada. Inicia sesión nuevamente.');
    });
    return () => setUnauthorizedListener(null);
  }, [endSession]);

  useEffect(() => {
    if (!session?.expiresAt) return;
    const ms = Math.max(0, Date.parse(session.expiresAt) - Date.now());
    const timer = setTimeout(() => {
      endSession('Tu sesión de 8 horas ha vencido. Inicia sesión nuevamente.');
    }, ms);
    return () => clearTimeout(timer);
  }, [session, endSession]);

  function toggleTheme() {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }

  if (!session) {
    return (
      <LoginPage
        notice={notice}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignedIn={(nextSession) => {
          const items = NAV_BY_ROLE[nextSession.user.role] || [];
          setSession(nextSession);
          setActiveKey(items[0]?.key || '');
          setNotice('');
        }}
      />
    );
  }

  const user = session.user;
  const navItems = NAV_BY_ROLE[user.role] || [];
  const currentKey = navItems.some((i) => i.key === activeKey) ? activeKey : navItems[0]?.key;

  function renderView() {
    if (user.role === 'SYSTEM_ADMIN') {
      if (currentKey === 'audit') return <AuditView />;
      return <StoresView />;
    }

    if (user.role === 'STORE_ADMIN') {
      switch (currentKey) {
        case 'products':
          return <ProductsView storeId={user.storeId} />;
        case 'clients':
          return <ClientsView storeId={user.storeId} />;
        case 'accounts':
          return <AccountsView storeId={user.storeId} />;
        case 'purchases':
          return <PurchasesView storeId={user.storeId} />;
        case 'statements':
          return <StatementsView storeId={user.storeId} />;
        case 'payments':
          return <PaymentsView storeId={user.storeId} />;
        default:
          return <StoreInfoView storeId={user.storeId} />;
      }
    }

    if (user.role === 'CLIENT') {
      switch (currentKey) {
        case 'catalog':
          return <ClientCatalogView />;
        case 'purchases':
          return <ClientPurchasesView />;
        case 'statements':
          return <ClientStatementsView />;
        case 'payments':
          return <ClientPaymentsView />;
        default:
          return <ClientOverviewView />;
      }
    }

    return null;
  }

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeKey={currentKey}
      onNavigate={setActiveKey}
      onSignOut={() => endSession('Has cerrado sesión correctamente.')}
      theme={theme}
      onToggleTheme={toggleTheme}
    >
      {renderView()}
    </AppShell>
  );
}
