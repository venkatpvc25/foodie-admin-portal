import { Link } from 'react-router-dom';
import { useAuth } from '../state/auth/AuthContext';

export function UnauthorizedPage() {
  const { logout } = useAuth();

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <p className="eyebrow">Access blocked</p>
        <h1>Admin role required</h1>
        <p className="muted">This portal only allows users with role ADMIN.</p>
        <button type="button" onClick={logout}>
          Clear session
        </button>
        <Link to="/login">Back to login</Link>
      </section>
    </main>
  );
}
