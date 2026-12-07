import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { tokenStore } from '../utils/axiosClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const abort = new AbortController();
    if (!tokenStore.get() && !tokenStore.refresh()) {
      setLoading(false);
      return () => abort.abort();
    }
    api.get('auth/me', { signal: abort.signal })
      .then(response => setUser(response.data.data))
      .catch(error => {
        if (error.code !== 'ERR_CANCELED') tokenStore.clear();
      })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('auth/login', { email, password });
    tokenStore.save(data);
    setUser(data.data);
    return data.data;
  }, []);

  const register = useCallback(async payload => {
    await api.post('auth/register', payload);
  }, []);

  // Thu hồi JWT trên server nếu gọi được; dù mất mạng vẫn xóa phiên giao diện.
  const logout = useCallback(async () => {
    let serverRevoked = false;
    try {
      await api.post('auth/logout', { refreshToken: tokenStore.refresh() || undefined });
      serverRevoked = true;
    } catch (error) {
      console.warn('Không thể thu hồi token trên server:', error.message);
    } finally {
      tokenStore.clear();
      setUser(null);
    }
    return serverRevoked;
  }, []);

  const value = useMemo(() => ({
    user, setUser, loading, login, register, logout,
    isAuthenticated: Boolean(user),
    isManager: ['manager', 'admin'].includes(user?.role),
    isAdmin: user?.role === 'admin'
  }), [user, loading, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth phải được dùng bên trong AuthProvider');
  return context;
};
