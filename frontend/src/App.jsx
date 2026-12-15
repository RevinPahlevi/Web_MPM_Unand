import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { BerandaProvider } from './context/BerandaContext';
import PublicLayout from './layouts/PublicLayout';
import HomePage from './pages/public/HomePage';

// Lazy-load halaman non-Beranda & seluruh Web Admin agar bundle awal Beranda super ringan
const UndangUndangPage = lazy(() => import('./pages/public/UndangUndangPage'));
const KepengurusanPage = lazy(() => import('./pages/public/KepengurusanPage'));
const KepengurusanDetailPage = lazy(() => import('./pages/public/KepengurusanDetailPage'));
const BeritaPage = lazy(() => import('./pages/public/BeritaPage'));
const BeritaDetailPage = lazy(() => import('./pages/public/BeritaDetailPage'));
const AspirasiPage = lazy(() => import('./pages/public/AspirasiPage'));

const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const KelolaBerandaPage = lazy(() => import('./pages/admin/KelolaBerandaPage'));
const KelolaAkunAdminPage = lazy(() => import('./pages/admin/KelolaAkunAdminPage'));
const KelolaUndangUndangPage = lazy(() => import('./pages/admin/KelolaUndangUndangPage'));
const KelolaKepengurusanPage = lazy(() => import('./pages/admin/KelolaKepengurusanPage'));
const KelolaUnitPage = lazy(() => import('./pages/admin/KelolaUnitPage'));
const KelolaBeritaPage = lazy(() => import('./pages/admin/KelolaBeritaPage'));
const KelolaAspirasiPage = lazy(() => import('./pages/admin/KelolaAspirasiPage'));

function RouteFallback() {
  return (
    <div className="min-h-screen w-full bg-[#071A12] flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-emerald-400/30 border-t-[#F5A623] animate-spin" />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <BerandaProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* WEBSITE PROFIL PUBLIK */}
            <Route element={<PublicLayout />}>
              {/* FR-PUB-01 — Beranda (Anggota 1) */}
              <Route path="/" element={<HomePage />} />

              {/* FR-PUB-02 — Undang-Undang (Anggota 2) */}
              <Route path="/undang-undang" element={<UndangUndangPage />} />

              {/* FR-PUB-04 — Kepengurusan (Anggota 2) */}
              <Route path="/kepengurusan" element={<KepengurusanPage />} />
              <Route path="/kepengurusan/:id" element={<KepengurusanDetailPage />} />

              {/* FR-PUB-03 — Berita & Detail Berita (Anggota 3) */}
              <Route path="/berita" element={<BeritaPage />} />
              <Route path="/berita/:id" element={<BeritaDetailPage />} />

              {/* FR-PUB-05 — Form Aspirasi & Masukan (Anggota 3) */}
              <Route path="/aspirasi" element={<AspirasiPage />} />
            </Route>

            {/* FR-ADM-01 — LOGIN WEB ADMIN */}
            <Route path="/admin/login" element={<AdminLoginPage />} />

            {/* WEB ADMIN TERPROTEKSI LOGIN */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/beranda" replace />} />

              {/* FR-ADM-02 — Kelola Beranda (Anggota 1) */}
              <Route path="beranda" element={<KelolaBerandaPage />} />

              {/* Pengelolaan Profil & Akun Admin (diakses dari tombol Profil Admin) */}
              <Route path="akun" element={<KelolaAkunAdminPage />} />

              {/* FR-ADM-03 — Kelola Undang-Undang (Anggota 2) */}
              <Route path="undang-undang" element={<KelolaUndangUndangPage />} />

              {/* FR-ADM-05 — Kelola Kepengurusan (Anggota 2) */}
              <Route path="kepengurusan" element={<KelolaKepengurusanPage />} />
              <Route path="kepengurusan/unit" element={<KelolaUnitPage />} />

              {/* FR-ADM-04 — Kelola Berita (Anggota 3) */}
              <Route path="berita" element={<KelolaBeritaPage />} />

              {/* FR-ADM-06 — Kelola Aspirasi & Masukan (Anggota 3) */}
              <Route path="aspirasi" element={<KelolaAspirasiPage />} />
            </Route>

            {/* Fallback jika rute tidak ditemukan */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BerandaProvider>
    </AuthProvider>
  );
}

export default App;
