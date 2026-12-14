#!/usr/bin/env bash
# Update aplikasi di server setelah ada perubahan di GitHub.
# Jalankan di server: bash /var/www/Web_MPM_Unand/deploy/update.sh
set -euo pipefail

APP_DIR="/var/www/Web_MPM_Unand"
cd "$APP_DIR"

echo "==> Ambil kode terbaru"
git pull --ff-only

echo "==> Install dependency"
npm ci --prefix backend --omit=dev
npm ci --prefix frontend

echo "==> Migrasi database"
npm run db:migrate --prefix backend

echo "==> Build frontend"
npm run build --prefix frontend

echo "==> Restart backend"
pm2 reload mpm-api

echo "Selesai."
