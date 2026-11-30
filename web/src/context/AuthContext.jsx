import { createContext, useContext, useMemo, useState } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('horsecare_token'));
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('horsecare_user') || 'null'); }
    catch { return null; }
  });

  const saveSession = (data) => {
    localStorage.setItem('horsecare_token', data.token);
    localStorage.setItem('horsecare_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  };

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    saveSession(data);
  };

  const register = async (details) => {
    const { data } = await api.post('/auth/register', details);
    saveSession(data);
  };

  const logout = () => {
    localStorage.removeItem('horsecare_token');
    localStorage.removeItem('horsecare_user');
    setToken(null);
    setUser(null);
  };

  const value = useMemo(() => ({ token, user, login, register, logout }), [token, user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
