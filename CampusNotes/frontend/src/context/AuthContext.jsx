import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setAuthLostHandler, tokenStore } from '../services/api';
import { authApi } from '../services/endpoints';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const HOME = { student: '/student', lecturer: '/lecturer', admin: '/admin' };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  const clear = useCallback(() => { tokenStore.clear(); setUser(null); }, []);

  useEffect(() => {
    setAuthLostHandler(clear);
    if (!tokenStore.get().access) { setBooting(false); return; }
    authApi.me().then(setUser).catch(clear).finally(() => setBooting(false));
  }, [clear]);

  const login = useCallback(async (identifier, password, portal) => {
    const data = await authApi.login({ identifier, password, portal });
    tokenStore.set({ access: data.access, refresh: data.refresh });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload);
    tokenStore.set({ access: data.access, refresh: data.refresh });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout(tokenStore.get().refresh);
    clear();
  }, [clear]);

  const refreshUser = useCallback(() => authApi.me().then(setUser), []);

  const value = useMemo(() => ({ user, booting, login, register, logout, refreshUser, setUser }),
    [user, booting, login, register, logout, refreshUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
