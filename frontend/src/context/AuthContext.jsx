import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentAdmin,
  loginAdmin,
  logoutAdmin,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    setLoading(true);
    try {
      const currentAdmin = await fetchCurrentAdmin();
      setAdmin(currentAdmin);
      return currentAdmin;
    } catch {
      setAdmin(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = useCallback(async (credentials) => {
    const response = await loginAdmin(credentials);
    const loggedInAdmin = response?.data?.admin || null;
    setAdmin(loggedInAdmin);
    return response;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAdmin();
    } finally {
      setAdmin(null);
    }
  }, []);

  const updateAdminState = useCallback((updatedFields) => {
    setAdmin((prev) => (prev ? { ...prev, ...updatedFields } : updatedFields));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAuthenticated: Boolean(admin),
        loading,
        login,
        logout,
        checkSession,
        updateAdminState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return context;
}
