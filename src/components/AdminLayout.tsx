import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../state/auth/AuthContext';

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/users', label: 'Users' },
  { to: '/restaurants', label: 'Restaurants' },
  { to: '/orders', label: 'Orders' },
  { to: '/coupons', label: 'Coupons' },
  { to: '/audit-logs', label: 'Audit Logs' },
];

export function AdminLayout() {
  const { logout, session } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">FO</span>
          <div>
            <strong>Food Order</strong>
            <span>Admin Portal</span>
          </div>
        </div>
        <nav className="nav-list" aria-label="Admin sections">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="session-box">
          <span>{session?.name ?? 'Admin'}</span>
          <button type="button" className="secondary-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>
      <section className="workspace">
        <Outlet />
      </section>
    </main>
  );
}
