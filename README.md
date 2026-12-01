# Web MPM Universitas Andalas

Lingkungan pengembangan full-stack dengan **React.js (Vite)**, **Express.js**, dan **PostgreSQL**.

## Struktur Folder

```text
Web_MPM_Unand/
├── backend/                # REST API (Express.js + PostgreSQL)
│   ├── db/init.sql         # Skrip inisialisasi skema awal PostgreSQL
│   ├── src/
│   │   ├── config/         # Konfigurasi env & connection pool PostgreSQL
│   │   ├── middlewares/    # Error handler & 404 handler
│   │   ├── routes/         # Definisi route API (/api/health, dll.)
│   │   ├── scripts/        # Skrip utilitas (testDb.js)
│   │   ├── app.js          # Konfigurasi Express app
│   │   └── server.js       # Entry point server
│   ├── .env.example
│   └── package.json
├── frontend/               # SPA Frontend (React.js + Vite)
│   ├── src/
│   │   ├── services/api.js # Axios instance (/api)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vite.config.js      # Proxy /api -> http://localhost:5000
│   ├── .env.example
│   └── package.json
├── docker-compose.yml      # Opsional: container PostgreSQL 17
└── package.json            # Skrip root untuk menjalankan backend & frontend bersamaan
```

## Prasyarat

- **Node.js** v20+ (terpasang: v22.15.0)
- **PostgreSQL** 17 (service lokal `postgresql-x64-17`) atau **Docker Desktop**

## Konfigurasi Database PostgreSQL

1. Pastikan database `web_mpm_unand` sudah dibuat di PostgreSQL lokal:
   ```sql
   CREATE DATABASE web_mpm_unand;
   ```
   *(Atau jalankan `docker compose up -d` jika menggunakan Docker.)*

2. Sesuaikan kredensial PostgreSQL di `backend/.env` (terutama `PGUSER`, `PGPASSWORD`, dan `PGDATABASE`).

3. (Opsional) Jalankan skema awal:
   ```powershell
   & "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d web_mpm_unand -f backend\db\init.sql
   ```

4. Uji koneksi database:
   ```powershell
   npm run db:test --prefix backend
   ```

## Menjalankan Lingkungan Pengembangan

Jalankan frontend dan backend secara bersamaan dari root proyek:

```powershell
npm run dev
```

- **Frontend (React + Vite):** `http://localhost:5173`
- **Backend (Express.js):** `http://localhost:5000`
- **Health Check API:** `http://localhost:5000/api/health`

Atau jalankan secara terpisah:

```powershell
npm run dev:backend
npm run dev:frontend
```
