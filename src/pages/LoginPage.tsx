import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Fish, KeyRound, LogIn, MessageCircle, UserPlus, X } from 'lucide-react';
import { RegistrasiGpsPicker } from '../components/RegistrasiGpsPicker';
import { useMinaKarta } from '../context/MinaKartaContext';
import { getDesaByKecamatan } from '../constants/wilayah';
import { parseFiniteCoordinate, validatePokdakanInput } from '../lib/aquaculture';
import { KECAMATAN_PURWAKARTA } from '../lib/constants';
import { requestPasswordReset } from '../lib/dataService';
import { formatNomorWA } from '../utils/formatters';

const ADMIN_HELP_WA_URL =
  'https://wa.me/6281122003344?text=' +
  encodeURIComponent(
    'Halo Admin MinaKarta Purwakarta, saya lupa PIN/kata sandi akun pembudidaya saya dan membutuhkan bantuan reset akun.'
  );

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'register' ? 'register' : 'login';
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);

  const { loginWithEmail, registerAccount } = useMinaKarta();
  const navigate = useNavigate();

  // Login State (WhatsApp number or admin email with @)
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Quick 6-Field Registration State
  const defaultKecamatan = 'Jatiluhur';
  const [namaKelompok, setNamaKelompok] = useState('');
  const [namaKetua, setNamaKetua] = useState('');
  const [kecamatan, setKecamatan] = useState(defaultKecamatan);
  const [desa, setDesa] = useState(getDesaByKecamatan(defaultKecamatan)[0] ?? '');
  const [noWa, setNoWa] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regLat, setRegLat] = useState<number | null>(null);
  const [regLng, setRegLng] = useState<number | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);

  // Forgot PIN / Password Modal State
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const desaOptions = getDesaByKecamatan(kecamatan);

  const handleKecamatanChange = (nextKecamatan: string) => {
    setKecamatan(nextKecamatan);
    const nextVillages = getDesaByKecamatan(nextKecamatan);
    setDesa(nextVillages[0] ?? '');
  };

  const handleWaBlur = () => {
    if (noWa.trim()) {
      setNoWa(formatNomorWA(noWa));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginWithEmail(loginIdentifier, password);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk ke akun.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const normalizedWa = formatNomorWA(noWa);
    setNoWa(normalizedWa);

    const validationErr = validatePokdakanInput({
      nama_kelompok: namaKelompok,
      nama_ketua: namaKetua,
      no_wa: normalizedWa,
      kecamatan,
      desa,
    });
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    if (!regPassword || regPassword.length < 6) {
      setErrorMsg('PIN / Kata Sandi minimal 6 karakter.');
      return;
    }

    const validLat = parseFiniteCoordinate(regLat);
    const validLng = parseFiniteCoordinate(regLng);
    if (validLat === null || validLng === null) {
      setErrorMsg(
        'Titik lokasi GPS kolam/KJA wajib ditandai terlebih dahulu sebelum mendaftar. Klik "Ambil Lokasi GPS Saya Sekarang" atau ketuk posisi kolam di peta.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await registerAccount({
        password: regPassword,
        nama_kelompok: namaKelompok,
        nama_ketua: namaKetua,
        no_wa: normalizedWa,
        kecamatan,
        desa,
        latitude: validLat,
        longitude: validLng,
      });
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mendaftarkan akun.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetFeedback(null);
    setResetBusy(true);
    try {
      await requestPasswordReset(resetEmail);
      setResetFeedback({
        type: 'success',
        text: 'Tautan reset kata sandi telah dikirim ke email admin tersebut.',
      });
    } catch (err) {
      setResetFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengirim email reset kata sandi. Silakan hubungi Admin via WhatsApp.',
      });
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        {/* Centered MinaKarta Emblem & Subtitle */}
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex flex-col items-center">
            {!logoError ? (
              <img
                src="/assets/aistudio/Gemini_Generated_Image_hc8o1shc8o1shc8o_cb50f3ad.jpeg"
                alt="Logo MinaKarta Purwakarta"
                onError={() => setLogoError(true)}
                className="h-20 w-20 sm:h-24 sm:w-24 rounded-full object-contain bg-white"
              />
            ) : (
              <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-[#133A2C] text-[#22C55E] shadow-sm">
                <Fish className="h-9 w-9" aria-hidden="true" />
              </span>
            )}
            <p className="mt-2.5 text-xs font-medium text-slate-500 max-w-md">
              Jejaring &amp; Etalase Stok Panen Pembudidaya Ikan Kabupaten Purwakarta
            </p>
          </div>

          <h1 className="text-2xl font-extrabold text-[#133A2C]">
            {tab === 'login' ? 'Masuk ke MinaKarta' : 'Daftar Pembudidaya Baru'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {tab === 'login'
              ? 'Masuk praktis menggunakan Nomor WhatsApp dan PIN akun Anda.'
              : 'Lengkapi data usaha dan tandai titik GPS kolam untuk langsung mengelola etalase stok panen.'}
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'login'}
            onClick={() => {
              setTab('login');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
              tab === 'login'
                ? 'bg-white text-[#133A2C] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Masuk</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'register'}
            onClick={() => {
              setTab('register');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
              tab === 'register'
                ? 'bg-white text-[#133A2C] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Daftar Baru</span>
          </button>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {errorMsg}
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="login-wa" className="block text-sm font-semibold text-slate-700">
                Nomor WhatsApp
              </label>
              <input
                id="login-wa"
                type="tel"
                required
                value={loginIdentifier}
                onChange={(e) => setLoginIdentifier(e.target.value)}
                placeholder="Contoh: 08123456789"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base font-mono-tabular text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                Gunakan nomor WhatsApp yang didaftarkan (admin tetap bisa memakai email).
              </p>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-slate-700"
              >
                PIN / Kata Sandi (Min. 6 karakter)
              </label>
              <input
                id="login-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Contoh: 123456 atau sandi mudah diingat"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(loginIdentifier.includes('@') ? loginIdentifier : '');
                    setResetFeedback(null);
                    setShowResetModal(true);
                  }}
                  className="text-xs font-semibold text-[#133A2C] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A2C] rounded"
                >
                  Lupa PIN / Kata Sandi?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#133A2C] px-4 py-3.5 text-base font-semibold text-white transition-colors hover:bg-[#1a4e3b] disabled:opacity-50"
            >
              {submitting ? 'Memproses...' : 'Masuk ke Dasbor'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            {/* 1. Nama Kelompok / Usaha Mandiri */}
            <div>
              <label
                htmlFor="reg-kelompok"
                className="block text-sm font-semibold text-slate-700"
              >
                Nama Kelompok (Pokdakan) / Usaha Mandiri <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-kelompok"
                type="text"
                required
                value={namaKelompok}
                onChange={(e) => setNamaKelompok(e.target.value)}
                placeholder="Contoh: Pokdakan Nila Lembah Sawah"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
              />
            </div>

            {/* 2. Nama Ketua / Pengelola */}
            <div>
              <label htmlFor="reg-ketua" className="block text-sm font-semibold text-slate-700">
                Nama Ketua / Pengelola <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-ketua"
                type="text"
                required
                value={namaKetua}
                onChange={(e) => setNamaKetua(e.target.value)}
                placeholder="Nama lengkap pengelola"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
              />
            </div>

            {/* 3 & 4. Dependent Kecamatan & Desa Dropdowns */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-kecamatan"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Kecamatan <span className="text-red-600">*</span>
                </label>
                <select
                  id="reg-kecamatan"
                  required
                  value={kecamatan}
                  onChange={(e) => handleKecamatanChange(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
                >
                  {KECAMATAN_PURWAKARTA.map((kec) => (
                    <option key={kec} value={kec}>
                      {kec}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-desa" className="block text-sm font-semibold text-slate-700">
                  Desa / Kelurahan <span className="text-red-600">*</span>
                </label>
                <select
                  id="reg-desa"
                  required
                  value={desa}
                  onChange={(e) => setDesa(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
                >
                  <option value="">Pilih Desa / Kelurahan</option>
                  {desaOptions.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 5. Nomor WhatsApp Aktif */}
            <div>
              <label htmlFor="reg-wa" className="block text-sm font-semibold text-slate-700">
                Nomor WhatsApp Aktif <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-wa"
                type="tel"
                required
                value={noWa}
                onChange={(e) => setNoWa(e.target.value)}
                onBlur={handleWaBlur}
                placeholder="Contoh: 08123456789"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base font-mono-tabular text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">
                Otomatis menjadi ID masuk akun sekaligus nomor WhatsApp kontak pembeli.
              </p>
            </div>

            {/* 6. Buat PIN / Kata Sandi */}
            <div>
              <label
                htmlFor="reg-password"
                className="block text-sm font-semibold text-slate-700"
              >
                PIN / Kata Sandi (Min. 6 karakter) <span className="text-red-600">*</span>
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Contoh: 123456 atau sandi mudah diingat"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-base text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
              />
            </div>

            {/* 7. Wajib Titik Lokasi GPS Kolam / KJA */}
            <RegistrasiGpsPicker
              latitude={regLat}
              longitude={regLng}
              onChange={(lat, lng) => {
                setRegLat(lat);
                setRegLng(lng);
                setErrorMsg(null);
              }}
            />

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full rounded-xl bg-[#133A2C] px-4 py-3.5 text-base font-bold text-white transition-colors hover:bg-[#1a4e3b] disabled:opacity-50"
            >
              {submitting ? 'Mendaftarkan Akun...' : 'Daftar & Masuk ke Dasbor'}
            </button>

            <p className="text-center text-xs text-slate-500">
              Detail foto lokasi, kapasitas wadah, segmen usaha, dan sertifikasi dapat dilengkapi
              di halaman Dasbor untuk mencapai 100% kelengkapan profil.
            </p>
          </form>
        )}
      </div>

      {/* Modal Bantuan Lupa PIN / Kata Sandi */}
      {showResetModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F3E8] text-[#133A2C]">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 id="reset-modal-title" className="text-base font-bold text-[#133A2C]">
                    Bantuan Reset PIN / Sandi
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pemulihan akses akun pembudidaya MinaKarta
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup jendela bantuan reset PIN"
                onClick={() => setShowResetModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-emerald-200 bg-[#E8F3E8]/60 p-4 space-y-2">
              <p className="text-xs leading-relaxed text-slate-700">
                Karena akun pembudidaya masuk menggunakan Nomor WhatsApp, silakan hubungi Admin
                jejaring MinaKarta via WhatsApp untuk memperbarui PIN Anda dengan cepat.
              </p>
              <a
                href={ADMIN_HELP_WA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#133A2C] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#1a4e3b]"
              >
                <MessageCircle className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                <span>Hubungi Admin via WhatsApp</span>
              </a>
            </div>

            <form onSubmit={handlePasswordReset} className="mt-5 border-t border-slate-100 pt-4 space-y-3">
              <label
                htmlFor="reset-email"
                className="block text-xs font-semibold text-slate-700"
              >
                Khusus Akun Admin (Email Terdaftar)
              </label>
              <input
                id="reset-email"
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="admin@minakarta.id"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
              />

              {resetFeedback && (
                <div
                  role="status"
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                    resetFeedback.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  {resetFeedback.text}
                </div>
              )}

              <button
                type="submit"
                disabled={resetBusy}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#133A2C] transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                {resetBusy ? 'Mengirim Tautan...' : 'Kirim Tautan Reset ke Email Admin'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
