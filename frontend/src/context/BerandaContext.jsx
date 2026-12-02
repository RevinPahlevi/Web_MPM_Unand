import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getPublicBeranda } from '../services/berandaService';
import { getErrorMessage } from '../services/api';

const BerandaContext = createContext(null);

export function BerandaProvider({ children }) {
  const [beranda, setBeranda] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refreshBeranda = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getPublicBeranda();
      setBeranda(data);
    } catch (err) {
      setError(
        getErrorMessage(err, 'Gagal memuat informasi Beranda MPM KM Universitas Andalas.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBeranda();
  }, [refreshBeranda]);

  return (
    <BerandaContext.Provider
      value={{
        beranda,
        loading,
        error,
        refreshBeranda,
      }}
    >
      {children}
    </BerandaContext.Provider>
  );
}

export function useBeranda() {
  const context = useContext(BerandaContext);
  if (!context) {
    throw new Error('useBeranda harus digunakan di dalam BerandaProvider.');
  }
  return context;
}
