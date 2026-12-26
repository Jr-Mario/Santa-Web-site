import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { api, setAuthToken } from '../services/api.ts';
import type { User } from '../types.ts';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; phone: string; password: string }) => Promise<User>;
  claimAdmin: (payload: { name: string; email: string; password: string }) => Promise<User>;
  refreshUser: () => Promise<void>;
  updateProfile: (payload: Partial<Pick<User, 'name' | 'phone' | 'address'>>) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const applySession = useCallback((token: string, nextUser: User) => {
    setAuthToken(token);
    setUser(nextUser);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
    applySession(res.data.token, res.data.user);
    return res.data.user;
  }, [applySession]);

  const register = useCallback(async (payload: { name: string; email: string; phone: string; password: string }) => {
    const res = await api.post<{ token: string; user: User }>('/auth/register', payload);
    applySession(res.data.token, res.data.user);
    return res.data.user;
  }, [applySession]);

  const claimAdmin = useCallback(async (payload: { name: string; email: string; password: string }) => {
    const res = await api.post<{ token: string; user: User }>('/auth/claim-admin', payload);
    applySession(res.data.token, res.data.user);
    return res.data.user;
  }, [applySession]);

  const refreshUser = useCallback(async () => {
    const res = await api.get<{ user: User }>('/auth/me');
    setUser(res.data.user);
  }, []);

  const updateProfile = useCallback(async (payload: Partial<Pick<User, 'name' | 'phone' | 'address'>>) => {
    if (!user) throw new Error('Not signed in');
    const res = await api.put<{ user: User }>(`/users/${user.id}`, payload);
    setUser(res.data.user);
    return res.data.user;
  }, [user]);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        claimAdmin,
        refreshUser,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
