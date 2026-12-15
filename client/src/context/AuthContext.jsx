/**
 * AuthContext — manages cookie-based admin session via /api/auth/*.
 * No JWT is ever stored in localStorage.
 */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { setCsrfToken, clearCsrfToken, setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin]     = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice]   = useState('');

  const clearAuthState = useCallback((message = '') => {
    clearCsrfToken();
    setAdmin(null);
    setSession(null);
    if (message) setNotice(message);
  }, []);

  // Register global 401 handler so expired/revoked sessions log out immediately
  useEffect(() => {
    setUnauthorizedHandler((msg) => clearAuthState(msg));
    return () => setUnauthorizedHandler(null);
  }, [clearAuthState]);

  // Verify existing HTTP-only cookie session on mount
  const refreshSession = useCallback(async () => {
    // Clean up any legacy token from earlier builds
    localStorage.removeItem('portfolio-admin-token');
    try {
      const res = await api.get('/auth/session');
      if (res.data?.authenticated && res.data?.data) {
        setCsrfToken(res.data.csrfToken);
        setAdmin(res.data.data);
        setSession(res.data.session || null);
        return true;
      }
      clearAuthState();
      return false;
    } catch {
      clearAuthState();
      return false;
    } finally {
      setLoading(false);
    }
  }, [clearAuthState]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  // Auto-clear local session if browser stays open past server expiration
  useEffect(() => {
    if (!session?.expiresAt) return undefined;
    const msLeft = new Date(session.expiresAt).getTime() - Date.now();
    if (msLeft <= 0) {
      clearAuthState('Your session has expired. Please sign in again.');
      return undefined;
    }
    const timer = setTimeout(() => {
      clearAuthState('Your session has expired. Please sign in again.');
    }, Math.min(msLeft, 2_147_483_647));
    return () => clearTimeout(timer);
  }, [session, clearAuthState]);

  const login = useCallback(async (email, password, rememberMe = false) => {
    setNotice('');
    const res = await api.post('/auth/login', { email, password, rememberMe });
    setCsrfToken(res.data.csrfToken);
    setAdmin(res.data.admin);
    setSession({
      rememberMe: Boolean(res.data.rememberMe),
      expiresAt:  res.data.expiresAt,
    });
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Session may already be expired/revoked — still clear client state
    } finally {
      clearAuthState('You have been signed out securely.');
    }
  }, [clearAuthState]);

  const clearNotice = useCallback(() => setNotice(''), []);

  return (
    <AuthContext.Provider
      value={{
        admin,
        session,
        loading,
        notice,
        clearNotice,
        login,
        logout,
        refreshSession,
        isAuthenticated: !!admin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
