import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { BerandaProvider } from './context/BerandaContext';
import AdminLayout from './layouts/AdminLayout';
import PublicLayout from './layouts/PublicLayout';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import KelolaAkunAdminPage from './pages/admin/KelolaAkunAdminPage';
import KelolaAspirasiPage from './pages/admin/KelolaAspirasiPage';
import KelolaBerandaPage from './pages/admin/KelolaBerandaPage';
import KelolaBeritaPage from './pages/admin/KelolaBeritaPage';
import KelolaKepengurusanPage from './pages/admin/KelolaKepengurusanPage';
import KelolaUndangUndangPage from './pages/admin/KelolaUndangUndangPage';
import KelolaUnitPage from './pages/admin/KelolaUnitPage';
import AspirasiPage from './pages/public/AspirasiPage';
import BeritaDetailPage from './pages/public/BeritaDetailPage';
import BeritaPage from './pages/public/BeritaPage';
import HomePage from './pages/public/HomePage';
import KepengurusanDetailPage from './pages/public/KepengurusanDetailPage';
import KepengurusanPage from './pages/public/KepengurusanPage';
import UndangUndangPage from './pages/public/UndangUndangPage';

function App() {
  return (
    <AuthProvider>
      <BerandaProvider>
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
      </BerandaProvider>
    </AuthProvider>
  );
}

export default App;
