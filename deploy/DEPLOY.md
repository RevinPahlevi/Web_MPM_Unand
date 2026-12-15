# Panduan Deploy: mpmkmunand.my.id

Susunan: **1 VPS Ubuntu 22.04/24.04** yang berisi Nginx (frontend + reverse proxy), Node.js + PM2 (backend), dan PostgreSQL.
Spesifikasi minimal: 1 vCPU, 1–2 GB RAM, 25 GB disk.

```
Browser ──HTTPS──> Nginx ──┬── /            -> frontend/dist (file statis)
                           ├── /uploads/    -> backend/uploads (file di disk)
                           └── /api/        -> Node Express :5000 (PM2) -> PostgreSQL
```

---

## 1. Beli domain & VPS, arahkan DNS

Di panel DNS domain `mpmkmunand.my.id`, buat dua record:

| Tipe | Nama  | Nilai        |
|------|-------|--------------|
| A    | `@`   | IP VPS       |
| A    | `www` | IP VPS       |

Tunggu propagasi (biasanya beberapa menit sampai beberapa jam). Cek dengan `ping mpmkmunand.my.id`.

## 2. Siapkan server (sekali saja)

Login: `ssh root@IP_VPS`

```bash
# Update & paket dasar
apt update && apt upgrade -y
apt install -y git nginx postgresql ufw

# Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
npm install -g pm2

# Firewall: hanya SSH, HTTP, HTTPS (port 5000 & 5432 tidak dibuka ke publik)
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable
```

**Kalau RAM VPS hanya 1 GB**, buat swap 2 GB supaya build frontend tidak gagal kehabisan memori:

```bash
fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
free -h      # baris "Swap" harus menunjukkan 2.0Gi
```

## 3. Buat database

```bash
sudo -u postgres psql
```

```sql
CREATE USER mpm_app WITH PASSWORD 'PASSWORD_DB_YANG_KUAT';
CREATE DATABASE web_mpm_unand OWNER mpm_app;
\q
```

## 4. Ambil kode & konfigurasi

```bash
mkdir -p /var/www && cd /var/www
git clone https://github.com/RevinPahlevi/Web_MPM_Unand.git
cd Web_MPM_Unand

cp backend/.env.production.example backend/.env
nano backend/.env     # isi semua nilai bertanda GANTI
```

Buat `JWT_SECRET` acak dengan:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> Backend **menolak jalan** di production kalau `JWT_SECRET` kosong, terlalu pendek, atau masih bertanda `GANTI`.

## 5. Install, migrasi, seed, build

```bash
npm ci --prefix backend --omit=dev
npm ci --prefix frontend

npm run db:migrate --prefix backend
npm run db:seed --prefix backend      # HANYA SEKALI, saat pertama deploy

npm run build --prefix frontend
```

## 6. Jalankan backend dengan PM2

```bash
pm2 start deploy/ecosystem.config.cjs
pm2 save
pm2 startup        # jalankan perintah yang ditampilkan, agar otomatis hidup saat reboot

curl http://127.0.0.1:5000/api/health    # harus merespons
```

## 7. Pasang Nginx

```bash
cp deploy/nginx/mpmkmunand.my.id.conf /etc/nginx/sites-available/mpmkmunand.my.id
ln -s /etc/nginx/sites-available/mpmkmunand.my.id /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Supaya file .mjs (worker viewer PDF) dikirim sebagai JavaScript
cp deploy/nginx/mjs-mime.conf /etc/nginx/conf.d/mjs-mime.conf

# Nginx (user www-data) perlu bisa membaca dist & uploads
chmod o+x /var/www /var/www/Web_MPM_Unand /var/www/Web_MPM_Unand/backend

nginx -t && systemctl reload nginx
```

Buka `http://mpmkmunand.my.id` untuk mengecek.

## 8. HTTPS (wajib: cookie login hanya terkirim lewat HTTPS di production)

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d mpmkmunand.my.id -d www.mpmkmunand.my.id --redirect
```

> Setelah certbot jalan, config situs di `/etc/nginx/sites-available/` sudah berisi pengaturan HTTPS. **Jangan menimpanya lagi** dengan `cp` dari repo; ubah langsung file di server.

Sertifikat diperpanjang otomatis. Setelah ini buka `https://mpmkmunand.my.id`, login admin, lalu **ganti password admin**.

> Catatan: `CORS_ORIGIN` di `.env` adalah `https://mpmkmunand.my.id`. Karena frontend dan API ada di domain yang sama, akses lewat `www.` tetap berjalan normal.

## 9. Pindahkan konten dari laptop (opsional)

Kalau data yang sudah diisi di laptop ingin dibawa ke server:

```bash
# Di laptop
pg_dump -U postgres -Fc web_mpm_unand > mpm.dump
scp mpm.dump root@IP_VPS:/tmp/
scp -r backend/uploads/images backend/uploads/documents root@IP_VPS:/var/www/Web_MPM_Unand/backend/uploads/

# Di server (ganti langkah db:seed di atas dengan ini)
sudo -u postgres pg_restore --clean --if-exists --no-owner --role=mpm_app -d web_mpm_unand /tmp/mpm.dump
```

## 10. Backup otomatis

```bash
crontab -e
# tambahkan baris:
0 2 * * * bash /var/www/Web_MPM_Unand/deploy/backup.sh >> /var/log/mpm-backup.log 2>&1
```

Backup DB + uploads tersimpan di `/var/backups/mpm`, 14 hari terakhir. Sesekali salin ke luar server (Google Drive atau laptop).

---

## Update setelah ada perubahan kode

Di laptop: commit & push ke GitHub. Lalu di server:

```bash
bash /var/www/Web_MPM_Unand/deploy/update.sh
```

Kalau ada perubahan di `frontend/public/sw.js`, naikkan `VERSION` (misal `mpm-v2`) supaya cache PWA pengguna diperbarui.

## Perintah berguna

| Keperluan            | Perintah                                   |
|----------------------|--------------------------------------------|
| Lihat log backend    | `pm2 logs mpm-api`                         |
| Status backend       | `pm2 status`                               |
| Restart backend      | `pm2 restart mpm-api`                      |
| Log error Nginx      | `tail -f /var/log/nginx/error.log`         |
| Masuk database       | `sudo -u postgres psql web_mpm_unand`      |
