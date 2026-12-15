import { useEffect, useMemo, useState } from 'react';
import { Loader2, Save, X } from 'lucide-react';
import { getDesaByKecamatan } from '../constants/wilayah';
import { validatePokdakanInput } from '../lib/aquaculture';
import {
  FASILITAS_OPTIONS,
  JENIS_KOLAM_OPTIONS,
  KECAMATAN_PURWAKARTA,
  KOMODITAS_UTAMA_OPTIONS,
  PURWAKARTA_CENTER,
  SEGMEN_USAHA_OPTIONS,
  SERTIFIKASI_OPTIONS,
} from '../lib/constants';
import type { PokdakanProfilePatch } from '../lib/dataService';
import { formatNomorWA } from '../utils/formatters';
import type { Pokdakan, SertifikasiEnum, TipePelakuEnum } from '../types/database';
import { LokasiPetaPicker } from './LokasiPetaPicker';

function toggleItem(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}

interface AdminEditPokdakanModalProps {
  pokdakan: Pokdakan | null;
  onClose: () => void;
  onSaveProfile: (pokdakanId: string, patch: PokdakanProfilePatch) => Promise<void>;
  onSaveVerification: (pokdakanId: string, verified: boolean) => Promise<void>;
}

export function AdminEditPokdakanModal({
  pokdakan,
  onClose,
  onSaveProfile,
  onSaveVerification,
}: AdminEditPokdakanModalProps) {
  const [tipePelaku, setTipePelaku] = useState<TipePelakuEnum>('Kelompok');
  const [namaKelompok, setNamaKelompok] = useState('');
  const [namaKetua, setNamaKetua] = useState('');
  const [noWa, setNoWa] = useState('');
  const [kecamatan, setKecamatan] = useState<string>(KECAMATAN_PURWAKARTA[6]);
  const [desa, setDesa] = useState('');
  const [alamatLengkap, setAlamatLengkap] = useState('');
  const [jenisKolam, setJenisKolam] = useState<string>(JENIS_KOLAM_OPTIONS[0]);
  const [sertifikasi, setSertifikasi] = useState<SertifikasiEnum>('Belum Ada');
  const [nomorSertifikat, setNomorSertifikat] = useState('');
  const [segmenUsaha, setSegmenUsaha] = useState<string[]>([]);
  const [komoditasUtama, setKomoditasUtama] = useState<string[]>([]);
  const [jumlahWadah, setJumlahWadah] = useState('');
  const [luasArea, setLuasArea] = useState('');
  const [kapasitasProduksi, setKapasitasProduksi] = useState('');
  const [fasilitas, setFasilitas] = useState<string[]>([]);
  const [latitude, setLatitude] = useState<number>(PURWAKARTA_CENTER[0]);
  const [longitude, setLongitude] = useState<number>(PURWAKARTA_CENTER[1]);
  const [isVerified, setIsVerified] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!pokdakan) return;
    setTipePelaku(pokdakan.tipe_pelaku ?? 'Kelompok');
    setNamaKelompok(pokdakan.nama_kelompok);
    setNamaKetua(pokdakan.nama_ketua);
    setNoWa(pokdakan.no_wa);
    setKecamatan(pokdakan.kecamatan);
    setDesa(pokdakan.desa);
    setAlamatLengkap(pokdakan.alamat_lengkap ?? '');
    setJenisKolam(pokdakan.jenis_kolam || JENIS_KOLAM_OPTIONS[0]);
    setSertifikasi(pokdakan.sertifikasi ?? 'Belum Ada');
    setNomorSertifikat(pokdakan.nomor_sertifikat ?? '');
    setSegmenUsaha(pokdakan.segmen_usaha ?? []);
    setKomoditasUtama(pokdakan.komoditas_utama ?? []);
    setJumlahWadah(pokdakan.jumlah_wadah ? String(pokdakan.jumlah_wadah) : '');
    setLuasArea(pokdakan.luas_area_m2 ? String(pokdakan.luas_area_m2) : '');
    setKapasitasProduksi(pokdakan.kapasitas_produksi ?? '');
    setFasilitas(pokdakan.fasilitas ?? []);
    setLatitude(Number(pokdakan.latitude ?? PURWAKARTA_CENTER[0]));
    setLongitude(Number(pokdakan.longitude ?? PURWAKARTA_CENTER[1]));
    setIsVerified(Boolean(pokdakan.is_verified));
    setErrorMsg(null);
  }, [pokdakan]);

  const desaOptions = useMemo(() => {
    const list = getDesaByKecamatan(kecamatan);
    if (desa && !list.includes(desa)) {
      return [desa, ...list];
    }
    return list;
  }, [kecamatan, desa]);

  if (!pokdakan) return null;

  const handleSubmit = async (e: React.FormEvent) => {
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

    setSaving(true);
    try {
      await onSaveProfile(pokdakan.id, {
        tipe_pelaku: tipePelaku,
        nama_kelompok: namaKelompok.trim(),
        nama_ketua: namaKetua.trim(),
        no_wa: normalizedWa,
        kecamatan,
        desa: desa.trim(),
        alamat_lengkap: alamatLengkap.trim() || null,
        jenis_kolam: jenisKolam,
        sertifikasi,
        nomor_sertifikat:
          sertifikasi !== 'Belum Ada' && nomorSertifikat.trim()
            ? nomorSertifikat.trim()
            : null,
        segmen_usaha: segmenUsaha,
        komoditas_utama: komoditasUtama,
        jumlah_wadah: jumlahWadah ? Number(jumlahWadah) : null,
        luas_area_m2: luasArea ? Number(luasArea) : null,
        kapasitas_produksi: kapasitasProduksi.trim() || null,
        fasilitas,
        latitude,
        longitude,
      });

      if (isVerified !== pokdakan.is_verified) {
        await onSaveVerification(pokdakan.id, isVerified);
      }

      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui data kelompok.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-edit-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-xs font-mono-tabular text-slate-500">{pokdakan.kode_kelompok}</p>
            <h2 id="admin-edit-title" className="text-lg font-extrabold text-[#133A2C]">
              Edit Data Kelompok: {pokdakan.nama_kelompok}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal edit data"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
            >
              {errorMsg}
            </div>
          )}

          {/* Identitas */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="adm-tipe" className="block text-xs font-semibold text-slate-700">
                Tipe Pelaku
              </label>
              <select
                id="adm-tipe"
                value={tipePelaku}
                onChange={(e) => setTipePelaku(e.target.value as TipePelakuEnum)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              >
                <option value="Kelompok">Kelompok (Pokdakan / UPR)</option>
                <option value="Perorangan">Perorangan / Usaha Mandiri</option>
              </select>
            </div>
            <div>
              <label htmlFor="adm-nama" className="block text-xs font-semibold text-slate-700">
                Nama Kelompok / Usaha <span className="text-red-600">*</span>
              </label>
              <input
                id="adm-nama"
                type="text"
                required
                value={namaKelompok}
                onChange={(e) => setNamaKelompok(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="adm-ketua" className="block text-xs font-semibold text-slate-700">
                Nama Ketua / Pengelola <span className="text-red-600">*</span>
              </label>
              <input
                id="adm-ketua"
                type="text"
                required
                value={namaKetua}
                onChange={(e) => setNamaKetua(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Wilayah & WA */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="adm-wa" className="block text-xs font-semibold text-slate-700">
                Nomor WhatsApp <span className="text-red-600">*</span>
              </label>
              <input
                id="adm-wa"
                type="tel"
                required
                value={noWa}
                onChange={(e) => setNoWa(e.target.value)}
                onBlur={() => noWa.trim() && setNoWa(formatNomorWA(noWa))}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="adm-kec" className="block text-xs font-semibold text-slate-700">
                Kecamatan <span className="text-red-600">*</span>
              </label>
              <select
                id="adm-kec"
                value={kecamatan}
                onChange={(e) => {
                  const nextKec = e.target.value;
                  setKecamatan(nextKec);
                  setDesa(getDesaByKecamatan(nextKec)[0] ?? '');
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              >
                {KECAMATAN_PURWAKARTA.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="adm-desa" className="block text-xs font-semibold text-slate-700">
                Desa / Kelurahan <span className="text-red-600">*</span>
              </label>
              <select
                id="adm-desa"
                required
                value={desa}
                onChange={(e) => setDesa(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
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

          <div>
            <label htmlFor="adm-alamat" className="block text-xs font-semibold text-slate-700">
              Alamat Lengkap
            </label>
            <input
              id="adm-alamat"
              type="text"
              value={alamatLengkap}
              onChange={(e) => setAlamatLengkap(e.target.value)}
              placeholder="Kampung, RT/RW, patokan lokasi kolam..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
            />
          </div>

          {/* Sertifikasi & Wadah */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="adm-kolam" className="block text-xs font-semibold text-slate-700">
                Jenis Wadah Budidaya
              </label>
              <select
                id="adm-kolam"
                value={jenisKolam}
                onChange={(e) => setJenisKolam(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              >
                {JENIS_KOLAM_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="adm-sertif" className="block text-xs font-semibold text-slate-700">
                Sertifikasi CPIB / CBIB
              </label>
              <select
                id="adm-sertif"
                value={sertifikasi}
                onChange={(e) => setSertifikasi(e.target.value as SertifikasiEnum)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              >
                {SERTIFIKASI_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="adm-no-sertif" className="block text-xs font-semibold text-slate-700">
                Nomor Sertifikat
              </label>
              <input
                id="adm-no-sertif"
                type="text"
                disabled={sertifikasi === 'Belum Ada'}
                value={nomorSertifikat}
                onChange={(e) => setNomorSertifikat(e.target.value)}
                placeholder="Contoh: CBIB-PWK-2026-014"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-mono-tabular disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
          </div>

          {/* Skala & Kapasitas */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="adm-wadah" className="block text-xs font-semibold text-slate-700">
                Jumlah Kolam / Petak
              </label>
              <input
                id="adm-wadah"
                type="number"
                min={0}
                value={jumlahWadah}
                onChange={(e) => setJumlahWadah(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="adm-luas" className="block text-xs font-semibold text-slate-700">
                Luas Area (m²)
              </label>
              <input
                id="adm-luas"
                type="number"
                min={0}
                value={luasArea}
                onChange={(e) => setLuasArea(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label
                htmlFor="adm-kapasitas"
                className="block text-xs font-semibold text-slate-700"
              >
                Kapasitas Produksi
              </label>
              <input
                id="adm-kapasitas"
                type="text"
                value={kapasitasProduksi}
                onChange={(e) => setKapasitasProduksi(e.target.value)}
                placeholder="2 Ton / Siklus"
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Segmen & Komoditas Utama */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-1.5">Segmen Usaha</p>
              <div className="grid grid-cols-2 gap-2">
                {SEGMEN_USAHA_OPTIONS.map((seg) => (
                  <label
                    key={seg}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium"
                  >
                    <input
                      type="checkbox"
                      checked={segmenUsaha.includes(seg)}
                      onChange={() => setSegmenUsaha((prev) => toggleItem(prev, seg))}
                      className="h-4 w-4 rounded border-slate-300 text-[#133A2C]"
                    />
                    <span>{seg}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-1.5">Fasilitas Layanan</p>
              <div className="grid grid-cols-2 gap-2">
                {FASILITAS_OPTIONS.map((fas) => (
                  <label
                    key={fas}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-medium"
                  >
                    <input
                      type="checkbox"
                      checked={fasilitas.includes(fas)}
                      onChange={() => setFasilitas((prev) => toggleItem(prev, fas))}
                      className="h-4 w-4 rounded border-slate-300 text-[#133A2C]"
                    />
                    <span>{fas}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700 mb-1.5">Komoditas Utama</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {KOMODITAS_UTAMA_OPTIONS.map((kom) => (
                <label
                  key={kom}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-2 text-xs font-medium"
                >
                  <input
                    type="checkbox"
                    checked={komoditasUtama.includes(kom)}
                    onChange={() => setKomoditasUtama((prev) => toggleItem(prev, kom))}
                    className="h-4 w-4 rounded border-slate-300 text-[#133A2C]"
                  />
                  <span>{kom}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Titik GPS */}
          <div className="border-t border-slate-100 pt-4">
            <LokasiPetaPicker
              latitude={latitude}
              longitude={longitude}
              onChange={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
              mapHeightClass="h-48"
              inputId="adm-gps-input"
            />
          </div>

          {/* Status Verifikasi */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 py-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#133A2C]">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#133A2C]"
              />
              <span>Akun Terverifikasi (Tampilkan stok di Etalase &amp; Peta Publik)</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#133A2C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b] disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
              )}
              <span>{saving ? 'Menyimpan...' : 'Simpan Koreksi Data'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
