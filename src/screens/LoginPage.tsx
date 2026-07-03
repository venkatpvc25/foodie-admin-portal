import { FormEvent, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../state/auth/AuthContext';

export function LoginPage() {
  const { isAuthenticated, login, loginWithPhone, requestPhoneOtp, session } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<'password' | 'phone'>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/dashboard';

  if (isAuthenticated && session?.role === 'ADMIN') {
    return <Navigate to={from} replace />;
  }

  async function submitPassword(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const nextSession = await login({ email, password });
      if (nextSession.role !== 'ADMIN') {
        navigate('/unauthorized', { replace: true });
        return;
      }
      navigate(from, { replace: true });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  async function submitPhone(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const nextSession = await loginWithPhone({ phone, verificationCode: otp });
      if (nextSession.role !== 'ADMIN') {
        navigate('/unauthorized', { replace: true });
        return;
      }
      navigate(from, { replace: true });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Phone login failed');
    } finally {
      setLoading(false);
    }
  }

  async function sendOtp() {
    setLoading(true);
    setMessage('');
    try {
      await requestPhoneOtp(phone);
      setMessage('OTP sent');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'OTP request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <div>
          <p className="eyebrow">Food Order</p>
          <h1>Admin login</h1>
        </div>
        <div className="segmented">
          <button type="button" className={mode === 'password' ? 'active' : ''} onClick={() => setMode('password')}>
            Password
          </button>
          <button type="button" className={mode === 'phone' ? 'active' : ''} onClick={() => setMode('phone')}>
            Phone OTP
          </button>
        </div>
        {mode === 'password' ? (
          <form className="form-grid" onSubmit={submitPassword}>
            <label>
              Email
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>
            <button type="submit" disabled={loading}>
              Login
            </button>
          </form>
        ) : (
          <form className="form-grid" onSubmit={submitPhone}>
            <label>
              Phone
              <input value={phone} onChange={(event) => setPhone(event.target.value)} required />
            </label>
            <button type="button" className="secondary-button" onClick={sendOtp} disabled={loading || !phone}>
              Send OTP
            </button>
            <label>
              OTP
              <input value={otp} onChange={(event) => setOtp(event.target.value)} required />
            </label>
            <button type="submit" disabled={loading}>
              Verify and login
            </button>
          </form>
        )}
        {message && <p className="form-message">{message}</p>}
      </section>
    </main>
  );
}
