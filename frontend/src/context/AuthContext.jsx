import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const demoMode = import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === 'true';

  useEffect(() => {
    if (demoMode) {
      setLoading(false);
      return undefined;
    }
    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
    return undefined;
  }, [demoMode]);

  useEffect(() => {
    if (!user || user.isDemo) return undefined;
    const socket = io(import.meta.env.VITE_SOCKET_URL || undefined, {
      withCredentials: true,
      autoConnect: false,
    });
    socket.connect();
    return () => socket.disconnect();
  }, [user]);

  const value = useMemo(() => ({
    user,
    loading,
    setUser,
    demoMode,
    createDemoSession(role) {
      if (!demoMode) throw new Error('Demo sign-in is available only in development mode.');
      const firstName = role[0].toUpperCase() + role.slice(1);
      const demoUser = {
        id: `demo-${role}`,
        name: `DineFlow ${firstName}`,
        email: `${role}@dineflow.demo`,
        role,
        status: 'active',
        isDemo: true,
      };
      setUser(demoUser);
      return demoUser;
    },
    async login(credentials) {
      const { data } = await api.post('/auth/login', credentials);
      setUser(data.user);
      return data.user;
    },
    async loginWithGoogle(credential, termsAccepted = false) {
      const { data } = await api.post('/auth/google', { credential, termsAccepted });
      setUser(data.user);
      return data.user;
    },
    async logout() {
      if (user?.isDemo) {
        setUser(null);
        return;
      }
      await api.post('/auth/logout');
      setUser(null);
    },
  }), [demoMode, user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
