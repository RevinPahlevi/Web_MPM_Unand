import { useCallback, useEffect, useState } from 'react';
import ConfirmDeleteModal from '../../components/common/ConfirmDeleteModal';
import NotificationBanner from '../../components/common/NotificationBanner';
import { useAuth } from '../../context/AuthContext';
import {
  changeMyAdminPassword,
  createAdminAccount,
  deleteAdminAccount,
  getAdminAccounts,
  updateAdminAccount,
  updateMyAdminProfile,
} from '../../services/adminAccountService';
import { getErrorMessage } from '../../services/api';

function PasswordField({ id, label, value, onChange, placeholder }) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete="new-password"
          placeholder={placeholder}
          className="block w-full rounded-2xl text-sm text-slate-900 bg-slate-50/70 pl-4 pr-11 py-2.5 border border-slate-200/90 outline-none transition-all duration-200 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
        >
          <span className="material-symbols-outlined text-[19px]">
            {visible ? 'visibility_off' : 'visibility'}
          </span>
        </button>
      </div>
    </div>
  );
}

export default function KelolaAkunAdminPage() {
  const { admin, updateAdminState } = useAuth();

  const [accounts, setAccounts] = useState([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [notification, setNotification] = useState(null);

  // State Profil Saya
  const [profileForm, setProfileForm] = useState({
    nama: admin?.nama || '',
    username: admin?.username || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // State Ubah Kata Sandi Saya
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  // State Modal Tambah / Edit Admin
  const [accountModal, setAccountModal] = useState(null); // { mode: 'create' | 'edit', id?, nama, username, password }
  const [savingAccountModal, setSavingAccountModal] = useState(false);
  const [modalError, setModalError] = useState('');

  // State Modal Konfirmasi Hapus
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (admin) {
      setProfileForm({
        nama: admin.nama || '',
        username: admin.username || '',
      });
    }
  }, [admin]);

  const loadAccounts = useCallback(async () => {
    setLoadingAccounts(true);
    try {
      const list = await getAdminAccounts();
      setAccounts(list);
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Memuat Akun Admin',
        message: getErrorMessage(err, 'Tidak dapat memuat daftar akun admin.'),
      });
    } finally {
      setLoadingAccounts(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setNotification(null);

    if (!profileForm.nama.trim() || !profileForm.username.trim()) {
      setNotification({
        type: 'error',
        title: 'Validasi Gagal',
        message: 'Nama lengkap dan username/email tidak boleh kosong.',
      });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await updateMyAdminProfile({
        nama: profileForm.nama.trim(),
        username: profileForm.username.trim(),
      });
      if (res?.data) {
        updateAdminState({
          nama: res.data.nama,
          username: res.data.username,
        });
      }
      await loadAccounts();
      setNotification({
        type: 'success',
        title: 'Profil Diperbarui',
        message: res?.message || 'Profil akun Anda berhasil disimpan.',
      });
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Memperbarui Profil',
        message: getErrorMessage(err),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setNotification(null);

    if (
      !passwordForm.currentPassword ||
      !passwordForm.newPassword ||
      !passwordForm.confirmPassword
    ) {
      setNotification({
        type: 'error',
        title: 'Validasi Gagal',
        message: 'Lengkapi kata sandi saat ini, kata sandi baru, dan konfirmasinya.',
      });
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setNotification({
        type: 'error',
        title: 'Kata Sandi Terlalu Pendek',
        message: 'Kata sandi baru minimal harus terdiri dari 8 karakter.',
      });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setNotification({
        type: 'error',
        title: 'Konfirmasi Tidak Cocok',
        message: 'Kata sandi baru dan konfirmasi kata sandi tidak sama.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await changeMyAdminPassword(passwordForm);
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setNotification({
        type: 'success',
        title: 'Kata Sandi Diperbarui',
        message: res?.message || 'Kata sandi akun berhasil diubah.',
      });
    } catch (err) {
      setNotification({
        type: 'error',
        title: 'Gagal Mengubah Kata Sandi',
        message: getErrorMessage(err),
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const openCreateModal = () => {
    setModalError('');
    setAccountModal({
      mode: 'create',
      nama: '',
      username: '',
      password: '',
    });
  };

  const openEditModal = (target) => {
    setModalError('');
    setAccountModal({
      mode: 'edit',
      id: target.id,
      nama: target.nama || '',
      username: target.username || '',
      password: '',
    });
  };

  const handleSaveAccountModal = async (e) => {
    e.preventDefault();
    setModalError('');

    if (!accountModal.nama.trim() || !accountModal.username.trim()) {
      setModalError('Nama lengkap dan username/email wajib diisi.');
      return;
    }

    if (accountModal.mode === 'create' && accountModal.password.length < 8) {
      setModalError('Kata sandi akun baru minimal 8 karakter.');
      return;
    }

    if (
      accountModal.mode === 'edit' &&
      accountModal.password &&
      accountModal.password.length < 8
    ) {
      setModalError('Kata sandi baru minimal 8 karakter.');
      return;
    }

    setSavingAccountModal(true);
    try {
      if (accountModal.mode === 'create') {
        const res = await createAdminAccount({
          nama: accountModal.nama.trim(),
          username: accountModal.username.trim(),
          password: accountModal.password,
        });
        setNotification({
          type: 'success',
          title: 'Akun Ditambahkan',
          message: res?.message || 'Akun admin baru berhasil dibuat.',
        });
      } else {
        const res = await updateAdminAccount(accountModal.id, {
          nama: accountModal.nama.trim(),
          username: accountModal.username.trim(),
          password: accountModal.password || undefined,
        });

        if (accountModal.id === admin?.id && res?.data) {
          updateAdminState({
            nama: res.data.nama,
            username: res.data.username,
          });
        }

        setNotification({
          type: 'success',
          title: 'Akun Diperbarui',
          message: res?.message || 'Data akun admin berhasil diperbarui.',
        });
      }

      setAccountModal(null);
      await loadAccounts();
    } catch (err) {
      setModalError(getErrorMessage(err));
    } finally {
      setSavingAccountModal(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteAdminAccount(deleteTarget.id);
      setDeleteTarget(null);
      await loadAccounts();
      setNotification({
        type: 'success',
        title: 'Akun Dihapus',
        message: res?.message || 'Akun admin berhasil dihapus.',
      });
    } catch (err) {
      setDeleteTarget(null);
      setNotification({
        type: 'error',
        title: 'Gagal Menghapus Akun',
        message: getErrorMessage(err),
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* BANNER PENGANTAR */}
      <div className="relative overflow-hidden bg-white rounded-3xl border border-emerald-900/10 p-6 sm:p-7 shadow-[0_8px_30px_-12px_rgba(0,53,39,0.08)]">
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-gradient-to-br from-emerald-100/70 via-emerald-50/40 to-transparent blur-2xl pointer-events-none"
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200/80">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Manajemen Akses Admin
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight pt-1">
              Profil &amp; Pengelolaan Akun Admin
            </h2>
            <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
              Perbarui identitas akun yang sedang Anda gunakan, ganti kata sandi,
              atau kelola daftar akun pengurus yang berwenang mengakses Web Admin.
            </p>
          </div>

          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 shrink-0">
            <span className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center font-display font-bold text-sm">
              {accounts.length}
            </span>
            <div className="leading-tight">
              <p className="text-xs font-bold text-slate-800">Total Admin</p>
              <p className="text-[11px] text-emerald-800/80">Akun terdaftar</p>
            </div>
          </div>
        </div>
      </div>

      {notification && (
        <NotificationBanner
          type={notification.type}
          title={notification.title}
          message={notification.message}
          onClose={() => setNotification(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* KOLOM KIRI: PROFIL SAYA & KATA SANDI */}
        <div className="lg:col-span-5 space-y-6">
          {/* KARTU PROFIL SAYA */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary to-emerald-600 text-white flex items-center justify-center font-display text-base font-extrabold shadow-sm shrink-0">
                {(profileForm.nama || admin?.nama || 'A').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Profil Akun Saya
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  Akun yang sedang aktif digunakan
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="myNama"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  id="myNama"
                  type="text"
                  value={profileForm.nama}
                  onChange={(e) =>
                    setProfileForm((prev) => ({ ...prev, nama: e.target.value }))
                  }
                  placeholder="Nama lengkap pengurus"
                  className="block w-full rounded-2xl text-sm text-slate-900 bg-slate-50/70 px-4 py-2.5 border border-slate-200/90 outline-none transition-all duration-200 hover:border-slate-300 focus:bg-white focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15"
                />
              </div>

              <div>
                <label
                  htmlFor="myUsername"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Email / Username <span className="text-rose-500">*</span>
                </label>
                <input
                  id="myUsername"
                  type="text"
                  value={profileForm.username}
                  onChange={(e) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      username: e.target.value,
                    }))
                  }
                  placeholder="admin@mpm.unand.ac.id"
                  className="block w-full rounded-2xl text-sm text-slate-900 bg-slate-50/70 px-4 py-2.5 border border-slate-200/90 outline-none transition-all duration-200 hover:border-slate-300 focus:bg-white focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="btn-shimmer relative overflow-hidden w-full h-11 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#003527] via-emerald-700 to-[#0a6b4f] text-white text-sm font-semibold shadow-md shadow-emerald-900/20 hover:shadow-lg transition-all disabled:opacity-65"
              >
                {savingProfile ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">
                      person_check
                    </span>
                    <span>Simpan Profil</span>
                  </>
                )}
              </button>
            </form>
          </section>

          {/* KARTU UBAH KATA SANDI */}
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex items-center gap-3.5 pb-4 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">
                  lock_reset
                </span>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Ubah Kata Sandi
                </h3>
                <p className="text-xs text-slate-500">
                  Minimal 8 karakter untuk keamanan akun
                </p>
              </div>
            </div>

            <form
              onSubmit={handleSavePassword}
              className="space-y-4"
              autoComplete="off"
              noValidate
            >
              <PasswordField
                id="currentPassword"
                label="Kata Sandi Saat Ini *"
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm((prev) => ({
                    ...prev,
                    currentPassword: e.target.value,
                  }))
                }
                placeholder="Masukkan kata sandi lama"
              />

              <PasswordField
                id="newPassword"
                label="Kata Sandi Baru *"
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm((prev) => ({
                    ...prev,
                    newPassword: e.target.value,
                  }))
                }
                placeholder="Minimal 8 karakter"
              />

              <PasswordField
                id="confirmPassword"
                label="Konfirmasi Kata Sandi Baru *"
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm((prev) => ({
                    ...prev,
                    confirmPassword: e.target.value,
                  }))
                }
                placeholder="Ulangi kata sandi baru"
              />

              <button
                type="submit"
                disabled={savingPassword}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-700 bg-emerald-50/70 hover:bg-emerald-700 text-emerald-800 hover:text-white text-sm font-semibold transition-all disabled:opacity-65"
              >
                {savingPassword ? (
                  <>
                    <span className="w-4 h-4 border-2 border-current/40 border-t-current rounded-full animate-spin" />
                    <span>Memperbarui...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[18px]">
                      key
                    </span>
                    <span>Perbarui Kata Sandi</span>
                  </>
                )}
              </button>
            </form>
          </section>
        </div>

        {/* KOLOM KANAN: DAFTAR & KELOLA SELURUH AKUN ADMIN */}
        <div className="lg:col-span-7">
          <section className="admin-card-smooth bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-[0_6px_24px_-12px_rgba(0,53,39,0.07)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/70 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">
                    shield_person
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Daftar Akun Admin
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tambah, perbarui, atau cabut akses akun pengurus
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary hover:bg-secondary text-white text-xs font-bold shadow-sm shadow-emerald-900/20 transition-all hover:-translate-y-0.5 shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]">
                  person_add
                </span>
                <span>Tambah Admin</span>
              </button>
            </div>

            {loadingAccounts ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-16 bg-slate-100 rounded-2xl" />
                <div className="h-16 bg-slate-100 rounded-2xl" />
              </div>
            ) : accounts.length === 0 ? (
              <div className="text-center py-10 text-sm text-slate-500">
                Belum ada data akun admin.
              </div>
            ) : (
              <div className="space-y-3">
                {accounts.map((item) => {
                  const isSelf = item.id === admin?.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border transition-all ${
                        isSelf
                          ? 'bg-emerald-50/40 border-emerald-200/90'
                          : 'bg-slate-50/60 border-slate-200/80 hover:bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center font-display text-sm font-extrabold shrink-0 ${
                            isSelf
                              ? 'bg-primary text-white shadow-sm'
                              : 'bg-white border border-slate-200 text-slate-700'
                          }`}
                        >
                          {(item.nama || 'A').charAt(0).toUpperCase()}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {item.nama}
                            </p>
                            {isSelf && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                Akun Anda
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {item.username}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Edit Akun"
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-emerald-400 hover:text-emerald-700 text-slate-700 text-xs font-semibold transition-colors"
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            edit
                          </span>
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          disabled={isSelf || accounts.length <= 1}
                          onClick={() => setDeleteTarget(item)}
                          title={
                            isSelf
                              ? 'Akun yang sedang login tidak dapat dihapus'
                              : 'Hapus Akun'
                          }
                          className="w-9 h-9 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white flex items-center justify-center transition-colors disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-rose-50 disabled:hover:text-rose-600"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            delete
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* MODAL TAMBAH / EDIT AKUN ADMIN */}
      {accountModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!savingAccountModal) setAccountModal(null);
          }}
        >
          <div
            className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200/80 p-6 sm:p-7 login-card-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-primary border border-emerald-200 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">
                    {accountModal.mode === 'create' ? 'person_add' : 'edit_square'}
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    {accountModal.mode === 'create'
                      ? 'Tambah Akun Admin'
                      : 'Edit Akun Admin'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {accountModal.mode === 'create'
                      ? 'Daftarkan akun pengurus baru'
                      : 'Perbarui informasi akun pengurus'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={savingAccountModal}
                onClick={() => setAccountModal(null)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <span className="material-symbols-outlined text-[18px]">
                  close
                </span>
              </button>
            </div>

            {modalError && (
              <div className="mt-4">
                <NotificationBanner
                  type="error"
                  message={modalError}
                  onClose={() => setModalError('')}
                />
              </div>
            )}

            <form
              onSubmit={handleSaveAccountModal}
              className="mt-5 space-y-4"
              autoComplete="off"
              noValidate
            >
              <div>
                <label
                  htmlFor="modalNama"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  id="modalNama"
                  type="text"
                  value={accountModal.nama}
                  onChange={(e) =>
                    setAccountModal((prev) => ({
                      ...prev,
                      nama: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Revin Pahlevi"
                  className="block w-full rounded-2xl text-sm text-slate-900 bg-slate-50/70 px-4 py-2.5 border border-slate-200/90 outline-none transition-all focus:bg-white focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15"
                />
              </div>

              <div>
                <label
                  htmlFor="modalUsername"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Email / Username <span className="text-rose-500">*</span>
                </label>
                <input
                  id="modalUsername"
                  type="text"
                  value={accountModal.username}
                  onChange={(e) =>
                    setAccountModal((prev) => ({
                      ...prev,
                      username: e.target.value,
                    }))
                  }
                  placeholder="nama@mpm.unand.ac.id"
                  className="block w-full rounded-2xl text-sm text-slate-900 bg-slate-50/70 px-4 py-2.5 border border-slate-200/90 outline-none transition-all focus:bg-white focus:border-emerald-600 focus:ring-4 focus:ring-emerald-500/15"
                />
              </div>

              <PasswordField
                id="modalPassword"
                label={
                  accountModal.mode === 'create'
                    ? 'Kata Sandi Awal *'
                    : 'Kata Sandi Baru (Opsional)'
                }
                value={accountModal.password}
                onChange={(e) =>
                  setAccountModal((prev) => ({
                    ...prev,
                    password: e.target.value,
                  }))
                }
                placeholder={
                  accountModal.mode === 'create'
                    ? 'Minimal 8 karakter'
                    : 'Kosongkan jika tidak diubah'
                }
              />

              <div className="pt-3 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={savingAccountModal}
                  onClick={() => setAccountModal(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingAccountModal}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-secondary text-white text-sm font-semibold shadow-md shadow-emerald-900/20 transition-all disabled:opacity-65"
                >
                  {savingAccountModal && (
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  )}
                  <span>
                    {accountModal.mode === 'create'
                      ? 'Simpan Akun'
                      : 'Simpan Perubahan'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS AKUN */}
      <ConfirmDeleteModal
        isOpen={Boolean(deleteTarget)}
        title="Hapus Akun Admin"
        itemName={
          deleteTarget ? `${deleteTarget.nama} (${deleteTarget.username})` : ''
        }
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
