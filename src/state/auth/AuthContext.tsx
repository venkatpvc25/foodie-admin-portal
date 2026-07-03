import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AuthSession, LoginRequest, PhoneLoginRequest } from '../../models/auth';
import { authService } from '../../services/authService';
import { clearStoredSession, getStoredSession, SESSION_CHANGED_EVENT, storeSession } from '../../services/tokenStorage';

interface AuthContextValue {
  session: AuthSession | null;
  isAuthenticated: boolean;
  login: (request: LoginRequest) => Promise<AuthSession>;
  requestPhoneOtp: (phone: string) => Promise<void>;
  loginWithPhone: (request: PhoneLoginRequest) => Promise<AuthSession>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => getStoredSession());

  useEffect(() => {
    function syncSession() {
      setSession(getStoredSession());
    }

    window.addEventListener(SESSION_CHANGED_EVENT, syncSession);
    window.addEventListener('storage', syncSession);
    return () => {
      window.removeEventListener(SESSION_CHANGED_EVENT, syncSession);
      window.removeEventListener('storage', syncSession);
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: Boolean(session?.accessToken),
      async login(request) {
        const nextSession = await authService.login(request);
        storeSession(nextSession);
        setSession(nextSession);
        return nextSession;
      },
      requestPhoneOtp(phone) {
        return authService.requestPhoneOtp({ phone });
      },
      async loginWithPhone(request) {
        const nextSession = await authService.loginWithPhone(request);
        storeSession(nextSession);
        setSession(nextSession);
        return nextSession;
      },
      logout() {
        clearStoredSession();
        setSession(null);
      },
    }),
    [session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return value;
}
