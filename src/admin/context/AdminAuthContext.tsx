import React, { createContext, useContext, useState } from 'react';
import { adminApi } from '../services/adminApi';

interface AdminAuthContextType {
  token: string | null;
  user: { id: number; email: string; role: string } | null;
  isAuthenticated: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
}

const AdminAuthContext = createContext<AdminAuthContextType>({
  token: null,
  user: null,
  isAuthenticated: false,
  login: async () => {},
  logout: () => {},
});

function isTokenValid(token: string | null): boolean {
  if (!token) return false;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payload = JSON.parse(atob(parts[1]));
    if (!payload.exp) return true;
    return Date.now() < payload.exp * 1000;
  } catch {
    return false;
  }
}

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    const savedToken = localStorage.getItem('admin_token');
    if (savedToken && !isTokenValid(savedToken)) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      return null;
    }
    return savedToken;
  });

  const [user, setUser] = useState<any>(() => {
    const savedToken = localStorage.getItem('admin_token');
    if (!savedToken || !isTokenValid(savedToken)) return null;
    try {
      return localStorage.getItem('admin_user') ? JSON.parse(localStorage.getItem('admin_user')!) : null;
    } catch {
      return null;
    }
  });

  const login = async (email: string, pass: string) => {
    const data = await adminApi.login(email, pass);
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('admin_token', data.token);
    localStorage.setItem('admin_user', JSON.stringify(data.user));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
  };

  React.useEffect(() => {
    const handleExpired = () => {
      logout();
    };
    window.addEventListener('admin:session-expired', handleExpired);
    return () => window.removeEventListener('admin:session-expired', handleExpired);
  }, []);

  return (
    <AdminAuthContext.Provider value={{ token, user, isAuthenticated: !!token && isTokenValid(token), login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => useContext(AdminAuthContext);
