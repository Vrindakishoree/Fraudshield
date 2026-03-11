import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { User, UserRole } from './types';
import { mockUsers } from './mock-data';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string, role: UserRole) => Promise<void>;
  logout: () => void;
  isRole: (role: UserRole | UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Mock auth provider. Replace with Supabase auth in production.
 * Note: In production, roles MUST be validated server-side via a user_roles table.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = sessionStorage.getItem('ap_fraud_user');
    if (stored) {
      try { setUser(JSON.parse(stored)); } catch { /* ignore */ }
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (email: string, _password: string) => {
    // Mock: match by email
    const found = mockUsers.find(u => u.email === email);
    if (!found) throw new Error('Invalid credentials');
    setUser(found);
    sessionStorage.setItem('ap_fraud_user', JSON.stringify(found));
  }, []);

  const signup = useCallback(async (email: string, _password: string, name: string, role: UserRole) => {
    const newUser: User = { id: `u-${Date.now()}`, email, name, role };
    setUser(newUser);
    sessionStorage.setItem('ap_fraud_user', JSON.stringify(newUser));
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    sessionStorage.removeItem('ap_fraud_user');
  }, []);

  const isRole = useCallback((role: UserRole | UserRole[]) => {
    if (!user) return false;
    return Array.isArray(role) ? role.includes(user.role) : user.role === role;
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, isRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
