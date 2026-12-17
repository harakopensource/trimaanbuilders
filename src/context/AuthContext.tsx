import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../lib/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  favoriteIds: string[];
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    whatsapp?: string;
    password: string;
    role: 'buyer' | 'seller' | 'agent' | 'builder';
    companyName?: string;
    officeAddress?: string;
    reraNumber?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  toggleFavorite: (propertyId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  const loadFavorites = useCallback(async () => {
    try {
      const res = await api.get('/favorites');
      setFavoriteIds(res.data.ids || []);
    } catch {
      setFavoriteIds([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('trimaan_access_token');
    if (!token) {
      setUser(null);
      setFavoriteIds([]);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
      await loadFavorites();
    } catch {
      setUser(null);
      setFavoriteIds([]);
    } finally {
      setLoading(false);
    }
  }, [loadFavorites]);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('trimaan_access_token', res.data.accessToken);
    localStorage.setItem('trimaan_refresh_token', res.data.refreshToken);
    setUser(res.data.user);
    await loadFavorites();
    return res.data.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone: string;
    whatsapp?: string;
    password: string;
    role: 'buyer' | 'seller' | 'agent' | 'builder';
    companyName?: string;
    officeAddress?: string;
    reraNumber?: string;
  }): Promise<User> => {
    const res = await api.post('/auth/register', payload);
    localStorage.setItem('trimaan_access_token', res.data.accessToken);
    localStorage.setItem('trimaan_refresh_token', res.data.refreshToken);
    setUser(res.data.user);
    setFavoriteIds([]);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore logout error
    }
    localStorage.removeItem('trimaan_access_token');
    localStorage.removeItem('trimaan_refresh_token');
    setUser(null);
    setFavoriteIds([]);
  };

  const toggleFavorite = async (propertyId: string): Promise<boolean> => {
    const res = await api.post(`/favorites/${propertyId}`);
    const saved = Boolean(res.data.saved);
    setFavoriteIds((prev) =>
      saved ? Array.from(new Set([...prev, propertyId])) : prev.filter((id) => id !== propertyId)
    );
    return saved;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        favoriteIds,
        login,
        register,
        logout,
        refreshUser,
        toggleFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
