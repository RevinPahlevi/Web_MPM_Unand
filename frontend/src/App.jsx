import { useEffect, useState } from 'react';
import { getHealthStatus } from './services/api';

function App() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHealthStatus();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(
        err.response?.data?.message ||
          'Tidak dapat terhubung ke server Express.js (pastikan backend berjalan di port 5000).'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const dbConnected = health?.database?.status === 'connected';

  return (
    <main className="container">
      <header className="hero">
        <span className="badge">Development Environment Ready</span>
        <h1>Web MPM Universitas Andalas</h1>
        <p className="subtitle">
          Stack: <strong>React.js (Vite)</strong> +{' '}
          <strong>Express.js</strong> + <strong>PostgreSQL</strong>
        </p>
      </header>

      <section className="card">
        <div className="card-header">
          <h2>Status Koneksi Sistem</h2>
          <button
            type="button"
            className="btn"
            onClick={checkHealth}
            disabled={loading}
          >
            {loading ? 'Memeriksa...' : 'Muat Ulang'}
          </button>
        </div>

        {loading && <p className="muted">Memeriksa koneksi backend dan database...</p>}

        {error && (
          <div className="alert alert-error">
            <strong>Backend Error:</strong> {error}
          </div>
        )}

        {!loading && health && (
          <div className="status-grid">
            <div className="status-item">
              <span className="label">Backend (Express.js)</span>
              <span className="pill pill-ok">Online</span>
              <small>{health.service}</small>
            </div>

            <div className="status-item">
              <span className="label">Database (PostgreSQL)</span>
              <span className={`pill ${dbConnected ? 'pill-ok' : 'pill-warn'}`}>
                {dbConnected ? 'Connected' : 'Disconnected'}
              </span>
              <small>
                {dbConnected
                  ? `Database: ${health.database.name} (${health.database.serverTime})`
                  : health.database?.error || 'Periksa konfigurasi backend/.env'}
              </small>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
