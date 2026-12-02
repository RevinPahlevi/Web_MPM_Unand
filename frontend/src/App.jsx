import { Navigate, Route, Routes } from 'react-router-dom';
import ModulePlaceholderPage from './components/common/ModulePlaceholderPage';
import ProtectedRoute from './components/common/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { BerandaProvider } from './context/BerandaContext';
import AdminLayout from './layouts/AdminLayout';
import PublicLayout from './layouts/PublicLayout';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import KelolaAkunAdminPage from './pages/admin/KelolaAkunAdminPage';
import KelolaBerandaPage from './pages/admin/KelolaBerandaPage';
import HomePage from './pages/public/HomePage';

function App() {
  return (
    <AuthProvider>
      <BerandaProvider>
        <Routes>
          {/* WEBSITE PROFIL PUBLIK */}
          <Route element={<PublicLayout />}>
            {/* FR-PUB-01 — Beranda (Anggota 1) */}
            <Route path="/" element={<HomePage />} />

            {/* Placeholder Rute Modul Anggota 2 & Anggota 3 */}
            <Route
              path="/undang-undang"
              element={
                <ModulePlaceholderPage
                  title="Undang-Undang & Produk Hukum"
                  moduleCode="FR-PUB-02"
                  owner="Anggota 2"
                />
              }
            />
            <Route
              path="/berita"
              element={
                <ModulePlaceholderPage
                  title="Berita & Warta Parlemen"
                  moduleCode="FR-PUB-03"
                  owner="Anggota 3"
                />
              }
            />
            <Route
              path="/kepengurusan"
              element={
                <ModulePlaceholderPage
                  title="Struktur Kepengurusan MPM KM UNAND"
                  moduleCode="FR-PUB-04"
                  owner="Anggota 2"
                />
              }
            />
            <Route
              path="/aspirasi"
              element={
                <ModulePlaceholderPage
                  title="Aspirasi & Masukan Mahasiswa"
                  moduleCode="FR-PUB-05"
                  owner="Anggota 3"
                />
              }
            />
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

            {/* Placeholder Rute Admin Modul Anggota 2 & Anggota 3 */}
            <Route
              path="undang-undang"
              element={
                <ModulePlaceholderPage
                  isAdmin
                  title="Kelola Undang-Undang"
                  moduleCode="FR-ADM-03"
                  owner="Anggota 2"
                />
              }
            />
            <Route
              path="berita"
              element={
                <ModulePlaceholderPage
                  isAdmin
                  title="Kelola Berita"
                  moduleCode="FR-ADM-04"
                  owner="Anggota 3"
                />
              }
            />
            <Route
              path="kepengurusan"
              element={
                <ModulePlaceholderPage
                  isAdmin
                  title="Kelola Kepengurusan"
                  moduleCode="FR-ADM-05"
                  owner="Anggota 2"
                />
              }
            />
            <Route
              path="aspirasi"
              element={
                <ModulePlaceholderPage
                  isAdmin
                  title="Kelola Aspirasi & Masukan"
                  moduleCode="FR-ADM-06"
                  owner="Anggota 3"
                />
              }
            />
          </Route>

          {/* Fallback jika rute tidak ditemukan */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BerandaProvider>
    </AuthProvider>
  );
}

export default App;
