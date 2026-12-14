import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Fish, KeyRound, LogIn, MessageCircle, UserPlus, X } from 'lucide-react';
import { LokasiPetaPicker } from '../components/LokasiPetaPicker';
import { useMinaKarta } from '../context/MinaKartaContext';
import { validatePokdakanInput } from '../lib/aquaculture';
import {
  JENIS_KOLAM_OPTIONS,
  KECAMATAN_PURWAKARTA,
  PURWAKARTA_CENTER,
  SERTIFIKASI_OPTIONS,
} from '../lib/constants';
import { requestPasswordReset } from '../lib/dataService';
import { formatNomorWA } from '../utils/formatters';
import type { SertifikasiEnum, TipePelakuEnum } from '../types/database';

const ADMIN_HELP_WA_URL =
  'https://wa.me/6281122003344?text=' +
  encodeURIComponent(
    'Halo Admin MinaKarta Purwakarta, saya lupa email/kata sandi akun pembudidaya saya dan membutuhkan bantuan reset akun.'
  );

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'register' ? 'register' : 'login';
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);

  const { loginWithEmail, registerAccount } = useMinaKarta();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Registration 6-row structured fields
  const [noWa, setNoWa] = useState('');
  const [tipePelaku, setTipePelaku] = useState<TipePelakuEnum>('Kelompok');
  const [namaKelompok, setNamaKelompok] = useState('');
  const [namaKetua, setNamaKetua] = useState('');
  const [kecamatan, setKecamatan] = useState(KECAMATAN_PURWAKARTA[6]); // Jatiluhur
  const [desa, setDesa] = useState('');
  const [tanggalTerdata, setTanggalTerdata] = useState(new Date().toISOString().slice(0, 10));
  const [jenisKolam, setJenisKolam] = useState(JENIS_KOLAM_OPTIONS[0]);
  const [sertifikasi, setSertifikasi] = useState<SertifikasiEnum>('Belum Ada');
  const [nomorSertifikat, setNomorSertifikat] = useState('');
  const [alamatLengkap, setAlamatLengkap] = useState('');
  const [latitude, setLatitude] = useState<number>(PURWAKARTA_CENTER[0]);
  const [longitude, setLongitude] = useState<number>(PURWAKARTA_CENTER[1]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);

  // Forgot Password Modal State
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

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
      await loginWithEmail(email, password);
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
      jenis_kolam: jenisKolam,
    });
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    setSubmitting(true);
    try {
      await registerAccount({
        email,
        password,
        tipe_pelaku: tipePelaku,
        nama_kelompok: namaKelompok,
        nama_ketua: namaKetua,
        no_wa: normalizedWa,
        kecamatan,
        desa,
        alamat_lengkap: alamatLengkap,
        tanggal_terdata: tanggalTerdata,
        jenis_kolam: jenisKolam,
        sertifikasi,
        nomor_sertifikat: sertifikasi !== 'Belum Ada' ? nomorSertifikat : null,
        latitude,
        longitude,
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
        text: 'Tautan reset kata sandi telah dikirim ke email Anda. Silakan periksa kotak masuk atau folder spam.',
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
    <div
      className={`mx-auto px-4 py-10 sm:px-6 transition-all ${
        tab === 'register' ? 'max-w-5xl' : 'max-w-2xl'
      }`}
    >
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        {/* Prominent Centered MinaKarta Logo & Subtitle */}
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
            Kelola etalase stok ikan konsumsi maupun benih, sertifikasi mutu, dan catatan
            realisasi panen kelompok Anda.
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
            <span>Daftar Pembudidaya</span>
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
              <label htmlFor="login-email" className="block text-sm font-semibold text-slate-700">
                Email Akun
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ketua@pokdakan.id"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-slate-700"
              >
                Kata Sandi
              </label>
              <input
                id="login-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetFeedback(null);
                    setShowResetModal(true);
                  }}
                  className="text-xs font-semibold text-[#133A2C] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A2C] rounded"
                >
                  Lupa Kata Sandi?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#133A2C] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a4e3b] disabled:opacity-50"
            >
              {submitting ? 'Memproses...' : 'Masuk ke Dasbor'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-5">
            {/* Baris 1 (Akun Login — 3 Kolom) */}
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700">
                  Email Aktif <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="kelompok@minakarta.id"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Kata Sandi / Password <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-wa" className="block text-xs font-semibold text-slate-700">
                  Nomor WhatsApp (Aktif) <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-wa"
                  type="tel"
                  required
                  value={noWa}
                  onChange={(e) => setNoWa(e.target.value)}
                  onBlur={handleWaBlur}
                  placeholder="081234567890 -> 628..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular focus:border-[#133A2C] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Baris 2 (Identitas Usaha — 3 Kolom) */}
            <div className="grid gap-4 md:grid-cols-3 border-t border-slate-100 pt-4">
              <div>
                <label htmlFor="reg-tipe" className="block text-xs font-semibold text-slate-700">
                  Kategori Usaha
                </label>
                <select
                  id="reg-tipe"
                  value={tipePelaku}
                  onChange={(e) => setTipePelaku(e.target.value as TipePelakuEnum)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                >
                  <option value="Kelompok">Kelompok (Pokdakan / UPR)</option>
                  <option value="Perorangan">Perorangan / Usaha Mandiri</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-kelompok"
                  className="block text-xs font-semibold text-slate-700"
                >
                  {tipePelaku === 'Kelompok' ? 'Nama Kelompok / Pokdakan' : 'Nama Usaha Mandiri'}{' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-kelompok"
                  type="text"
                  required
                  value={namaKelompok}
                  onChange={(e) => setNamaKelompok(e.target.value)}
                  placeholder={
                    tipePelaku === 'Kelompok'
                      ? 'Contoh: Mulya Berkah Citarum'
                      : 'Contoh: Mina Jaya Farm'
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-ketua" className="block text-xs font-semibold text-slate-700">
                  Nama Pengelola / Ketua <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-ketua"
                  type="text"
                  required
                  value={namaKetua}
                  onChange={(e) => setNamaKetua(e.target.value)}
                  placeholder="Nama lengkap pengelola"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Baris 3 (Wilayah & Tanggal — 3 Kolom) */}
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label
                  htmlFor="reg-kecamatan"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Kecamatan <span className="text-red-600">*</span>
                </label>
                <select
                  id="reg-kecamatan"
                  value={kecamatan}
                  onChange={(e) => setKecamatan(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                >
                  {KECAMATAN_PURWAKARTA.map((kec) => (
                    <option key={kec} value={kec}>
                      {kec}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-desa" className="block text-xs font-semibold text-slate-700">
                  Desa / Kelurahan <span className="text-red-600">*</span>
                </label>
                <input
                  id="reg-desa"
                  type="text"
                  required
                  value={desa}
                  onChange={(e) => setDesa(e.target.value)}
                  placeholder="Contoh: Jatimekar"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-tanggal"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Tanggal Terdata
                </label>
                <input
                  id="reg-tanggal"
                  type="date"
                  value={tanggalTerdata}
                  onChange={(e) => setTanggalTerdata(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular focus:border-[#133A2C] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Baris 4 (Sertifikasi & Jenis Wadah — 3 Kolom) */}
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label htmlFor="reg-kolam" className="block text-xs font-semibold text-slate-700">
                  Jenis Wadah Budidaya
                </label>
                <select
                  id="reg-kolam"
                  value={jenisKolam}
                  onChange={(e) => setJenisKolam(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                >
                  {JENIS_KOLAM_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-sertifikasi"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Sertifikasi Mutu (Opsional)
                </label>
                <select
                  id="reg-sertifikasi"
                  value={sertifikasi}
                  onChange={(e) => setSertifikasi(e.target.value as SertifikasiEnum)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                >
                  {SERTIFIKASI_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-no-sertifikat"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nomor Sertifikat (Opsional)
                </label>
                <input
                  id="reg-no-sertifikat"
                  type="text"
                  disabled={sertifikasi === 'Belum Ada'}
                  value={nomorSertifikat}
                  onChange={(e) => setNomorSertifikat(e.target.value)}
                  placeholder={
                    sertifikasi === 'Belum Ada'
                      ? 'Pilih CPIB/CBIB terlebih dahulu'
                      : 'Contoh: CBIB-PWK-2026-014'
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular focus:border-[#133A2C] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>
            </div>

            {/* Baris 5 (Alamat Lokasi Lengkap — Lebar Penuh) */}
            <div>
              <label htmlFor="reg-alamat" className="block text-xs font-semibold text-slate-700">
                Alamat Lokasi Lengkap
              </label>
              <input
                id="reg-alamat"
                type="text"
                value={alamatLengkap}
                onChange={(e) => setAlamatLengkap(e.target.value)}
                placeholder="Kampung, RT/RW, patokan jalan..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
              />
            </div>

            {/* Baris 6 (Peta & Koordinat — 2 Kolom Sejajar 7:5) */}
            <div className="border-t border-slate-100 pt-4">
              <LokasiPetaPicker
                latitude={latitude}
                longitude={longitude}
                onChange={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
                inputId="reg-gps-coord"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#133A2C] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a4e3b] disabled:opacity-50"
            >
              {submitting ? 'Mendaftarkan Kelompok...' : 'Daftar & Masuk ke Dasbor'}
            </button>
          </form>
        )}

      </div>

      {/* Modal Lupa Kata Sandi / Bantuan Reset Akun */}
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
                    Reset Kata Sandi Akun
                  </h2>
                  <p className="text-xs text-slate-500">
                    Masukkan email akun pembudidaya yang terdaftar
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup jendela reset kata sandi"
                onClick={() => setShowResetModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handlePasswordReset} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email Terdaftar <span className="text-red-600">*</span>
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="ketua@pokdakan.id"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                />
              </div>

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
                className="w-full rounded-xl bg-[#133A2C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a4e3b] disabled:opacity-50"
              >
                {resetBusy ? 'Mengirim Tautan...' : 'Kirim Tautan Reset ke Email'}
              </button>
            </form>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-500">
                Lupa email pendaftaran atau mengalami kendala masuk akun?
              </p>
              <a
                href={ADMIN_HELP_WA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#16A34A]/30 bg-[#E8F3E8] px-4 py-2.5 text-xs font-bold text-[#133A2C] transition-colors hover:bg-[#d8ebd8]"
              >
                <MessageCircle className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
                <span>Hubungi Admin via WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
