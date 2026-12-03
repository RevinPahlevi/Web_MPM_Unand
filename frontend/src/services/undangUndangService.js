import api from './api';

// FR-PUB-02 & FR-ADM-03 — Undang-Undang (Anggota 2)

function buildFormData(payload) {
  const formData = new FormData();
  formData.append('judul', payload.judul);
  formData.append('nomor_peraturan', payload.nomor_peraturan);
  formData.append('tahun', String(payload.tahun));
  formData.append('deskripsi', payload.deskripsi);
  formData.append('kategori_id', String(payload.kategori_id ?? ''));
  if (payload.file instanceof File) {
    formData.append('file', payload.file);
  }
  return formData;
}

export async function getPublicUndangUndang(params = {}) {
  const { data } = await api.get('/public/undang-undang', { params });
  return { items: data?.data || [], meta: data?.meta || {} };
}

export async function getPublicUndangUndangById(id) {
  const { data } = await api.get(`/public/undang-undang/${id}`);
  return data?.data || null;
}

export async function getAdminUndangUndang(params = {}) {
  const { data } = await api.get('/admin/undang-undang', { params });
  return { items: data?.data || [], meta: data?.meta || {} };
}

export async function createUndangUndang(payload) {
  const { data } = await api.post('/admin/undang-undang', buildFormData(payload));
  return data;
}

export async function updateUndangUndang(id, payload) {
  const { data } = await api.put(`/admin/undang-undang/${id}`, buildFormData(payload));
  return data;
}

export async function deleteUndangUndang(id) {
  const { data } = await api.delete(`/admin/undang-undang/${id}`);
  return data;
}

// ---- Kategori produk hukum ----

export async function getPublicKategori() {
  const { data } = await api.get('/public/kategori-produk-hukum');
  return data?.data || [];
}

export async function getAdminKategori() {
  const { data } = await api.get('/admin/kategori-produk-hukum');
  return data?.data || [];
}

export async function createKategori(payload) {
  const { data } = await api.post('/admin/kategori-produk-hukum', payload);
  return data;
}

export async function updateKategori(id, payload) {
  const { data } = await api.put(`/admin/kategori-produk-hukum/${id}`, payload);
  return data;
}

export async function deleteKategori(id) {
  const { data } = await api.delete(`/admin/kategori-produk-hukum/${id}`);
  return data;
}

/**
 * Mencocokkan jenis dokumen hasil pembacaan PDF dengan kategori yang tersedia.
 * @param {'UUD'|'UU'|'TAP'|'KEPUTUSAN'|''} jenis
 */
export function tebakKategori(jenis, kategoriList = []) {
  const pola = {
    UUD: /\b(uud|uu)\b|undang/i,
    UU: /\b(uud|uu)\b|undang/i,
    TAP: /\btap\b|ketetapan/i,
    KEPUTUSAN: /keputusan/i,
  }[jenis];
  if (!pola) return null;
  return kategoriList.find((k) => pola.test(k.nama) && !/dicabut/i.test(k.nama)) || null;
}
