import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  clearAuthTokens,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/signBridgeApi';
import type { AuthUser, UserRole } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (username: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    username: string;
    email: string;
    password: string;
    role: UserRole;
    fullName?: string;
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const login = async (username: string, password: string) => {
    const res = await loginUser({ username, password });
    setUser(res.user);
    return res.user;
  };

  const register = async (payload: {
    username: string;
    email: string;
    password: string;
    role: UserRole;
    fullName?: string;
  }) => {
    const res = await registerUser(payload);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try {
      await logoutUser();
    } finally {
      clearAuthTokens();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
