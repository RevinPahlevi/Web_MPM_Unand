export const MOCK_PROKER_UNGGULAN = [
  {
    id: 'proker-1',
    nomor: '01',
    komisi: 'Badan Musyawarah & Legislasi',
    judul: 'Sidang Umum KM UNAND',
    deskripsi:
      'Forum permusyawaratan tertinggi mahasiswa Universitas Andalas untuk membahas ketetapan konstitusi, GBHK, serta laporan pertanggungjawaban lembaga eksekutif dan legislatif.',
    keterangan: 'Cakupan: 15 Fakultas & Seluruh UKM',
  },
  {
    id: 'proker-2',
    nomor: '02',
    komisi: 'Komisi I — Legislasi & Hukum',
    judul: 'Sekolah Legislatif Mahasiswa',
    deskripsi:
      'Program kaderisasi dan pelatihan perancangan peraturan mahasiswa (legal drafting), teknik persidangan, serta penguatan etika parlemen bagi delegasi fakultas.',
    keterangan: 'Cakupan: Delegasi DPMF & Mahasiswa Aktif',
  },
  {
    id: 'proker-3',
    nomor: '03',
    komisi: 'Komisi III — Aspirasi & Advokasi',
    judul: 'Serap Aspirasi & Dialog Publik',
    deskripsi:
      'Kanal tatap muka terbuka dan audiensi berkala bersama perwakilan fakultas untuk menghimpun keluhan akademik, fasilitas kampus, hingga advokasi ke pimpinan Rektorat.',
    keterangan: 'Cakupan: Sivitas Akademika UNAND',
  },
];

export const MOCK_BERANDA = {
  judul: 'Parlemen Berintegritas Mengawal Aspirasi Mahasiswa Andalas',
  deskripsi_mpm: [
    'Majelis Permusyawaratan Mahasiswa Keluarga Mahasiswa Universitas Andalas (MPM KM UNAND) berkedudukan sebagai lembaga legislatif tertinggi di lingkungan mahasiswa Universitas Andalas yang memegang amanah konstitusi dari 15 fakultas.',
    'Secara independen, transparan, dan berkeadilan, MPM KM UNAND menjalankan fungsi legislasi, pengawasan terhadap kinerja eksekutif, serta penyaluran aspirasi mahasiswa demi kemajuan bersama sivitas akademika.',
  ].join('\n\n'),
  visi: 'Terwujudnya MPM KM Universitas Andalas sebagai lembaga legislatif mahasiswa yang berintegritas, responsif, transparan, dan berkeadilan demi kemaslahatan Keluarga Mahasiswa Universitas Andalas.',
  misi: [
    'Penguatan Legislasi: Merumuskan dan mengesahkan regulasi kemahasiswaan yang adaptif, konstitusional, dan berpihak pada mahasiswa.',
    'Pengawasan Konstruktif: Melaksanakan fungsi kontrol objektif terhadap pelaksanaan program kerja BEM KM UNAND.',
    'Kanalisasi Aspirasi: Menyerap, mengkaji, dan mengadvokasi aspirasi mahasiswa lintas 15 fakultas secara bertanggung jawab.',
    'Tata Kelola Transparan: Menghadirkan informasi publik, risalah sidang, dan produk hukum yang mudah diakses mahasiswa.',
  ].join('\n'),
  gambar_utama: '',
  kontak: [
    'Alamat: Gedung Pusat Kegiatan Mahasiswa (PKM) Lt. 2, Kampus Limau Manis, Padang, Sumatera Barat 25163',
    'Jam Layanan: Senin - Jumat, Pukul 09.00 - 17.00 WIB',
    'Email: mpm@km.unand.ac.id',
    'Telepon: +62 812-6789-0123',
  ].join('\n'),
  periode_aktif: 'Periode 2025/2026',
  proker_unggulan: MOCK_PROKER_UNGGULAN,
  instagram_handle: '@mpmkmunand',
  instagram_url: 'https://www.instagram.com/mpmkmunand',
  instagram_deskripsi:
    'Ikuti dokumentasi sidang paripurna, dengar pendapat umum, kajian strategis, dan aktivitas legislatif MPM KM Universitas Andalas secara langsung melalui kanal Instagram resmi kami.',
};

export const MOCK_PIMPINAN = [
  {
    id: 'mock-wk1',
    nama_lengkap: 'Muhammad Farhan Al-Rasyid',
    jabatan: 'Wakil Ketua I',
    divisi_komisi: 'Bidang Legislasi & Pengawasan Internal',
    foto_url: '',
  },
  {
    id: 'mock-ketum',
    nama_lengkap: 'Ahmad Zaki Ramadhan',
    jabatan: 'Ketua Umum',
    divisi_komisi: 'Pimpinan Majelis Permusyawaratan Mahasiswa',
    foto_url: '',
  },
  {
    id: 'mock-wk2',
    nama_lengkap: 'Aisyah Putri Maharani',
    jabatan: 'Wakil Ketua II',
    divisi_komisi: 'Bidang Aspirasi, Humas & Kesekretariatan',
    foto_url: '',
  },
];

export const MOCK_BERITA = [
  {
    id: 'mock-news-1',
    judul: 'Sidang Paripurna I MPM KM UNAND Sahkan Agenda Legislasi Tahunan',
    gambar_url: '',
    isi_berita:
      'Majelis Permusyawaratan Mahasiswa KM Universitas Andalas resmi mengesahkan Program Legislasi Mahasiswa (Prolegma) periode berjalan bersama delegasi dari 15 fakultas di Ruang Sidang PKM.',
    tanggal_publikasi: '2025-11-18T09:00:00.000Z',
  },
  {
    id: 'mock-news-2',
    judul: 'Dengar Pendapat Umum: Komisi III Himpun Aspirasi Fasilitas Kampus Limau Manis',
    gambar_url: '',
    isi_berita:
      'Komisi Aspirasi dan Advokasi menggelar forum dialog terbuka guna menampung masukan mahasiswa terkait layanan transportasi kampus, ruang diskusi, serta transparansi UKT.',
    tanggal_publikasi: '2025-11-10T14:30:00.000Z',
  },
  {
    id: 'mock-news-3',
    judul: 'Evaluasi Tengah Periode Kinerja Eksekutif KM UNAND Berjalan Transparan',
    gambar_url: '',
    isi_berita:
      'Melalui mekanisme pengawasan konstitusional, MPM KM UNAND memaparkan catatan evaluasi objektif dan rekomendasi strategis terhadap realisasi program kerja BEM KM UNAND.',
    tanggal_publikasi: '2025-10-29T10:00:00.000Z',
  },
];

export const MOCK_INSTAGRAM_HIGHLIGHTS = [
  {
    id: 'ig-1',
    tag: 'Sidang Paripurna',
    caption: 'Pengesahan Ketetapan & Agenda Legislasi KM UNAND',
    accent: 'from-emerald-900/90 via-[#0E3A26] to-[#071A12]',
  },
  {
    id: 'ig-2',
    tag: 'Serap Aspirasi',
    caption: 'Dialog Terbuka Bersama Perwakilan 15 Fakultas',
    accent: 'from-[#145335] via-[#0B2419] to-[#071A12]',
  },
  {
    id: 'ig-3',
    tag: 'Sekolah Legislatif',
    caption: 'Pelatihan Legal Drafting & Teknik Persidangan',
    accent: 'from-[#0E3A26] via-[#092A1B] to-[#071A12]',
  },
  {
    id: 'ig-4',
    tag: 'Kajian Publik',
    caption: 'Rilis Sikap & Pengawasan Kebijakan Kampus',
    accent: 'from-[#12452D] via-[#0B2419] to-[#071A12]',
  },
];
