import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';
import {
  fetchCurrentAdmin,
  loginAdmin,
  logoutAdmin,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const checkedOnceRef = useRef(false);

  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(isAdminRoute);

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
      checkedOnceRef.current = true;
      setLoading(false);
    }
  }, []);

  // Hanya periksa sesi admin saat berada di rute /admin agar halaman publik tidak memicu 401 di console
  useEffect(() => {
    if (isAdminRoute && !checkedOnceRef.current) {
      checkSession();
    } else if (!isAdminRoute && loading) {
      setLoading(false);
    }
  }, [isAdminRoute, loading, checkSession]);

  const login = useCallback(async (credentials) => {
    const response = await loginAdmin(credentials);
    const loggedInAdmin = response?.data?.admin || null;
    setAdmin(loggedInAdmin);
    checkedOnceRef.current = true;
    return response;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutAdmin();
    } finally {
      setAdmin(null);
      checkedOnceRef.current = true;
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
