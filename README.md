# Website Profil Publik & Web Admin MPM KM Universitas Andalas

Proyek tahap **pengembangan lokal (development)** berdasarkan **BRD-MPM-UNAND-001 (Versi 1.1)**.

## Tech Stack
- **Frontend:** React.js + Vite + Tailwind CSS + React Router + Axios
- **Backend:** Node.js + Express.js + PostgreSQL (`pg`)
- **Keamanan Level Aplikasi:** `bcryptjs` (hash password), JWT di `HttpOnly` cookie, proteksi CSRF (Double-Submit Cookie), sanitasi input anti-XSS, parameterized query anti-SQL Injection, dan validasi tipe + ukuran + magic bytes file upload lokal (`multer`).

---

## Struktur Folder

```text
Web_MPM_Unand/
├── backend/
│   ├── src/
│   │   ├── config/             # env.js & pool koneksi PostgreSQL (db.js)
│   │   ├── controllers/        # auth.controller.js, beranda.controller.js
│   │   ├── db/
│   │   │   ├── migrations/     # 001_initial_schema.sql (6 tabel BRD)
│   │   │   ├── migrate.js      # Runner migrasi otomatis
│   │   │   └── seed.js         # Seeder 1 akun Admin default & 1 data Beranda
│   │   ├── middlewares/        # authMiddleware, csrfMiddleware, sanitizeMiddleware, uploadMiddleware, errorHandler
│   │   ├── routes/             # auth.routes, public.routes, admin.routes, health.routes
│   │   ├── scripts/            # testDb.js
│   │   ├── utils/              # password.js, jwt.js, sanitize.js
│   │   ├── app.js
│   │   └── server.js
│   ├── uploads/
│   │   ├── images/             # Penyimpanan lokal gambar (JPG/PNG/WebP)
│   │   └── documents/          # Penyimpanan lokal dokumen PDF (Undang-Undang)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/common/  # NotificationBanner, ConfirmDeleteModal, ProtectedRoute, ModulePlaceholderPage
│   │   ├── context/            # AuthContext, BerandaContext
│   │   ├── layouts/            # PublicLayout (5 menu), AdminLayout (5 menu)
│   │   ├── pages/
│   │   │   ├── public/         # HomePage (FR-PUB-01)
│   │   │   └── admin/          # AdminLoginPage (FR-ADM-01), KelolaBerandaPage (FR-ADM-02)
│   │   ├── services/           # api.js, authService.js, berandaService.js
│   │   ├── utils/              # berandaParser.js
│   │   ├── App.jsx
│   │   └── index.css
│   ├── .env.example
│   └── package.json
└── package.json
```

---

## Panduan Menjalankan di Lokal (Untuk Seluruh Anggota Tim)

### 1. Prasyarat
- **Node.js** v20+
- **PostgreSQL** aktif di lokal (port default `5432`)

### 2. Instalasi Dependensi
Dari folder root proyek:
```powershell
npm run install:all
```

### 3. Konfigurasi Environment Lokal
Salin file `.env.example` menjadi `.env` jika belum ada:
- `backend/.env.example` -> `backend/.env`
- `frontend/.env.example` -> `frontend/.env`

Sesuaikan kredensial PostgreSQL lokal pada `backend/.env` (`PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`), lalu buat database `web_mpm_unand` di PostgreSQL lokal:
```sql
CREATE DATABASE web_mpm_unand;
```

### 4. Jalankan Migrasi 6 Tabel & Seeder Awal
```powershell
npm run db:setup
```
Perintah di atas menjalankan `db:migrate` (membuat 6 tabel: `admin`, `beranda`, `undang_undang`, `berita`, `kepengurusan`, `aspirasi`) dilanjutkan `db:seed`.

**Akun Admin Default (Seeder Lokal):**
- **Username/Email:** `admin@mpm.unand.ac.id`
- **Password:** `AdminMPM2025!`
*(Dapat diubah melalui variabel `SEED_ADMIN_*` di `backend/.env` sebelum menjalankan seeder.)*

### 5. Jalankan Server Pengembangan
```powershell
npm run dev
```
- **Website Profil Publik:** `http://localhost:5173`
- **Login Web Admin:** `http://localhost:5173/admin/login`
- **Backend API:** `http://localhost:5000`
- **Health Check:** `http://localhost:5000/api/health`

---

## Panduan Kolaborasi untuk Anggota 2 & Anggota 3

Seluruh utilitas inti sudah siap dipakai tanpa mengubah kode Anggota 1:

### Backend (`backend/src/`)
- **Proteksi Endpoint Admin:** Seluruh rute yang dipasang di `src/routes/admin.routes.js` otomatis dilindungi `authMiddleware` (JWT) dan `csrfProtection`.
- **Upload File Lokal (`src/middlewares/uploadMiddleware.js`):**
  - Gambar (JPG/PNG/WebP, maks. 5 MB): `uploadImage('nama_field')` -> hasil path tersimpan di `req.file.publicUrl` (`/uploads/images/...`).
  - Dokumen PDF (maks. 10 MB, untuk Undang-Undang): `uploadPdf('file')` -> hasil path tersimpan di `req.file.publicUrl` (`/uploads/documents/...`).
  - Hapus file lama saat update/delete: `await deleteLocalFile(fileUrl)`.
- **Anti-XSS & Anti-SQL Injection:** Seluruh request JSON/query disanitasi oleh `sanitizeRequest`. Untuk multipart form-data, pasang `sanitizeRequest` setelah middleware upload. Selalu gunakan parameterized query (`query('SELECT ... WHERE id = $1', [id])`).

### Frontend (`frontend/src/`)
- **API Client (`src/services/api.js`):** Sudah mengirim cookie sesi (`withCredentials: true`) dan menyisipkan header `X-CSRF-Token` secara otomatis untuk `POST`/`PUT`/`PATCH`/`DELETE`.
- **Komponen UI Reusable:**
  - `src/components/common/NotificationBanner.jsx` — Notifikasi sukses/error/warning Bahasa Indonesia.
  - `src/components/common/ConfirmDeleteModal.jsx` — Modal Konfirmasi Hapus standar.
- **Rute Placeholder (`src/App.jsx`):**
  - Anggota 2: ganti placeholder `/undang-undang`, `/kepengurusan`, `/admin/undang-undang`, `/admin/kepengurusan`.
  - Anggota 3: ganti placeholder `/berita`, `/aspirasi`, `/admin/berita`, `/admin/aspirasi`.
