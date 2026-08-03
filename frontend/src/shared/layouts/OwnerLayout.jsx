import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { apiRequest } from '../services/apiClient';
import '../styles/ownerPanel.css';

const navItems = [
  { to: '/owner', label: 'Dashboard', end: true },
  { to: '/owner/products', label: 'Productos' },
  { to: '/owner/store', label: 'Información' },
  { to: '/owner/orders', label: 'Pedidos' },
];

export function OwnerLayout() {
  const { logout } = useAuth();
  const [storeName, setStoreName] = useState('');

  useEffect(() => {
    apiRequest('/api/owner/store/')
      .then((store) => setStoreName(store?.name || ''))
      .catch(() => setStoreName(''));
  }, []);

  return (
    <div className="owner-shell">
      <aside className="owner-sidebar">
        <div className="owner-sidebar__brand">Panel Owner</div>
        {storeName ? <div className="owner-sidebar__meta">{storeName}</div> : null}
        <nav className="owner-sidebar__nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `owner-nav-link${isActive ? ' active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <button type="button" className="owner-sidebar__logout" onClick={logout}>
          Cerrar sesión
        </button>
      </aside>
      <main className="owner-main">
        <Outlet />
      </main>
    </div>
  );
}
