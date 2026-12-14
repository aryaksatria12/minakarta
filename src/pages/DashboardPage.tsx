import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CertificationBadge } from '../components/CertificationBadge';
import { FishSpeciesIcon } from '../components/FishSpeciesIcons';
import { KartuQRPokdakan } from '../components/KartuQRPokdakan';
import { LokasiPetaPicker } from '../components/LokasiPetaPicker';
import { PWAInstallBanner } from '../components/PWAInstallBanner';
import { StatusLabel } from '../components/StatusLabel';
import { useMinaKarta } from '../context/MinaKartaContext';
import {
  formatHargaPerUnit,
  formatRelativeUpdate,
  formatStockQuantity,
  formatTanggalPanen,
  validateEtalaseInput,
  validatePokdakanInput,
} from '../lib/aquaculture';
import {
  JENIS_KOLAM_OPTIONS,
  KECAMATAN_PURWAKARTA,
  KOMODITAS_LIST,
  PURWAKARTA_CENTER,
  SERTIFIKASI_OPTIONS,
} from '../lib/constants';
import {
  exportHarvestLogsCsv,
  STATUS_OPTIONS_FOR_FORM,
  uploadFishPhoto,
} from '../lib/dataService';
import { requestAiStockDescription, type DescriptionContext } from '../lib/aiDescription';
import { compressImageToJpeg } from '../utils/imageCompressor';
import { formatNomorWA, isStockStaleOver14Days } from '../utils/formatters';
import type {
  EtalaseProduksi,
  KategoriProdukEnum,
  KomoditasEnum,
  SertifikasiEnum,
  StatusPanenEnum,
  TipePelakuEnum,
} from '../types/database';

export function DashboardPage() {
  const {
    session,
    activePokdakan,
    pokdakanList,
    etalaseList,
    logsList,
    addEtalase,
    updateEtalase,
    removeEtalase,
    addHarvestLog,
    savePokdakanProfile,
  } = useMinaKarta();

  const [activeTab, setActiveTab] = useState<'stok' | 'realisasi' | 'profil'>('stok');
  const [showStockForm, setShowStockForm] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  // Add / Edit Stock Form State
  const [kategoriProduk, setKategoriProduk] = useState<KategoriProdukEnum>('Konsumsi');
  const [namaPembudidaya, setNamaPembudidaya] = useState(activePokdakan?.nama_ketua ?? '');
  const [komoditas, setKomoditas] = useState<KomoditasEnum>('Nila');
  const [komoditasLainnya, setKomoditasLainnya] = useState('');
  const [statusPanen, setStatusPanen] = useState<StatusPanenEnum>('SIAP_PANEN');
  const [estimasiJumlah, setEstimasiJumlah] = useState('');
  const [ukuranIkan, setUkuranIkan] = useState('8-10 ekor/kg');
  const [hargaPerUnit, setHargaPerUnit] = useState('');
  const [tanggalPanen, setTanggalPanen] = useState(new Date().toISOString().slice(0, 10));
  const [keterangan, setKeterangan] = useState('');
  const [existingFotoUrl, setExistingFotoUrl] = useState<string | null>(null);
  const [compressedImage, setCompressedImage] = useState<{
    blob: Blob;
    dataUrl: string;
    info: string;
  } | null>(null);

  // Optional Pond-Specific Location & WA Contact State
  const [useCustomPondInfo, setUseCustomPondInfo] = useState(false);
  const [noWaKontak, setNoWaKontak] = useState('');
  const [kecamatanKolam, setKecamatanKolam] = useState(
    activePokdakan?.kecamatan ?? KECAMATAN_PURWAKARTA[6]
  );
  const [desaKolam, setDesaKolam] = useState('');
  const [pondLat, setPondLat] = useState<number>(
    activePokdakan?.latitude ?? PURWAKARTA_CENTER[0]
  );
  const [pondLng, setPondLng] = useState<number>(
    activePokdakan?.longitude ?? PURWAKARTA_CENTER[1]
  );

  const [stockError, setStockError] = useState<string | null>(null);
  const [stockBusy, setStockBusy] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [refreshSuccessId, setRefreshSuccessId] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNotice, setAiNotice] = useState<{
    type: 'success' | 'fallback' | 'error';
    text: string;
  } | null>(null);

  // Realisasi Panen Form State
  const [logKategori, setLogKategori] = useState<KategoriProdukEnum>('Konsumsi');
  const [logPembudidaya, setLogPembudidaya] = useState(activePokdakan?.nama_ketua ?? '');
  const [logKomoditas, setLogKomoditas] = useState<KomoditasEnum>('Nila');
  const [logJumlah, setLogJumlah] = useState('');
  const [logHarga, setLogHarga] = useState('');
  const [logTanggal, setLogTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [logPembeli, setLogPembeli] = useState('');
  const [logMessage, setLogMessage] = useState<string | null>(null);

  // Profile Edit State (Structured 6-row layout)
  const [profTipePelaku, setProfTipePelaku] = useState<TipePelakuEnum>(
    activePokdakan?.tipe_pelaku ?? 'Kelompok'
  );
  const [profNama, setProfNama] = useState(activePokdakan?.nama_kelompok ?? '');
  const [profKetua, setProfKetua] = useState(activePokdakan?.nama_ketua ?? '');
  const [profWa, setProfWa] = useState(activePokdakan?.no_wa ?? '');
  const [profKecamatan, setProfKecamatan] = useState(
    activePokdakan?.kecamatan ?? KECAMATAN_PURWAKARTA[6]
  );
  const [profDesa, setProfDesa] = useState(activePokdakan?.desa ?? '');
  const [profTanggalTerdata, setProfTanggalTerdata] = useState(
    activePokdakan?.tanggal_terdata ?? new Date().toISOString().slice(0, 10)
  );
  const [profAlamatLengkap, setProfAlamatLengkap] = useState(
    activePokdakan?.alamat_lengkap ?? ''
  );
  const [profKolam, setProfKolam] = useState(
    activePokdakan?.jenis_kolam ?? JENIS_KOLAM_OPTIONS[0]
  );
  const [profSertifikasi, setProfSertifikasi] = useState<SertifikasiEnum>(
    activePokdakan?.sertifikasi ?? 'Belum Ada'
  );
  const [profNomorSertifikat, setProfNomorSertifikat] = useState(
    activePokdakan?.nomor_sertifikat ?? ''
  );
  const [profLat, setProfLat] = useState<number>(
    activePokdakan?.latitude ?? PURWAKARTA_CENTER[0]
  );
  const [profLng, setProfLng] = useState<number>(
    activePokdakan?.longitude ?? PURWAKARTA_CENTER[1]
  );
  const [profStatus, setProfStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!activePokdakan) return;
    setNamaPembudidaya(activePokdakan.nama_ketua);
    setLogPembudidaya(activePokdakan.nama_ketua);
    setKecamatanKolam(activePokdakan.kecamatan);
    setPondLat(activePokdakan.latitude ?? PURWAKARTA_CENTER[0]);
    setPondLng(activePokdakan.longitude ?? PURWAKARTA_CENTER[1]);

    setProfTipePelaku(activePokdakan.tipe_pelaku ?? 'Kelompok');
    setProfNama(activePokdakan.nama_kelompok);
    setProfKetua(activePokdakan.nama_ketua);
    setProfWa(activePokdakan.no_wa);
    setProfKecamatan(activePokdakan.kecamatan);
    setProfDesa(activePokdakan.desa);
    setProfTanggalTerdata(
      activePokdakan.tanggal_terdata ?? new Date().toISOString().slice(0, 10)
    );
    setProfAlamatLengkap(activePokdakan.alamat_lengkap ?? '');
    setProfKolam(activePokdakan.jenis_kolam);
    setProfSertifikasi(activePokdakan.sertifikasi ?? 'Belum Ada');
    setProfNomorSertifikat(activePokdakan.nomor_sertifikat ?? '');
    setProfLat(activePokdakan.latitude ?? PURWAKARTA_CENTER[0]);
    setProfLng(activePokdakan.longitude ?? PURWAKARTA_CENTER[1]);
  }, [activePokdakan]);

  const myEtalase = useMemo(() => {
    if (!activePokdakan) return [];
    return etalaseList.filter((item) => item.pokdakan_id === activePokdakan.id);
  }, [etalaseList, activePokdakan]);

  const myLogs = useMemo(() => {
    if (!activePokdakan) return [];
    return logsList.filter((log) => log.pokdakan_id === activePokdakan.id);
  }, [logsList, activePokdakan]);

  const pokdakanMap = useMemo(
    () => new Map(pokdakanList.map((p) => [p.id, p])),
    [pokdakanList]
  );

  if (!session || !activePokdakan) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#133A2C]">Masuk untuk Mengakses Dasbor</h1>
        <p className="mt-2 text-sm text-slate-600">
          Silakan masuk atau daftarkan akun kelompok pembudidaya Anda terlebih dahulu untuk
          memperbarui stok panen dan melihat catatan realisasi.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-flex items-center rounded-xl bg-[#133A2C] px-5 py-3 text-sm font-semibold text-white"
        >
          Masuk / Daftar Pembudidaya
        </Link>
      </div>
    );
  }

  const openCreateForm = () => {
    setEditingItemId(null);
    setKategoriProduk('Konsumsi');
    setNamaPembudidaya(activePokdakan.nama_ketua);
    setKomoditas('Nila');
    setKomoditasLainnya('');
    setStatusPanen('SIAP_PANEN');
    setEstimasiJumlah('');
    setUkuranIkan('8-10 ekor/kg');
    setHargaPerUnit('');
    setTanggalPanen(new Date().toISOString().slice(0, 10));
    setKeterangan('');
    setExistingFotoUrl(null);
    setCompressedImage(null);
    setUseCustomPondInfo(false);
    setNoWaKontak('');
    setKecamatanKolam(activePokdakan.kecamatan);
    setDesaKolam('');
    setPondLat(activePokdakan.latitude ?? PURWAKARTA_CENTER[0]);
    setPondLng(activePokdakan.longitude ?? PURWAKARTA_CENTER[1]);
    setStockError(null);
    setUploadStatus(null);
    setAiNotice(null);
    setShowStockForm(true);
  };

  const openEditForm = (item: EtalaseProduksi) => {
    setEditingItemId(item.id);
    setKategoriProduk(item.kategori_produk ?? 'Konsumsi');
    setNamaPembudidaya(item.nama_pembudidaya);
    setKomoditas(item.komoditas);
    setKomoditasLainnya(item.komoditas_lainnya ?? '');
    setStatusPanen(item.status_panen === 'TERJUAL' ? 'SIAP_PANEN' : item.status_panen);
    setEstimasiJumlah(String(item.estimasi_tonase_kg));
    setUkuranIkan(item.ukuran_ekor_per_kg);
    setHargaPerUnit(item.harga_per_kg ? String(item.harga_per_kg) : '');
    setTanggalPanen(item.tanggal_perkiraan_panen);
    setKeterangan(item.keterangan ?? '');
    setExistingFotoUrl(item.foto_url);
    setCompressedImage(null);

    const hasCustom = Boolean(
      item.no_wa_kontak ||
        item.kecamatan_kolam ||
        item.desa_kolam ||
        (item.latitude && item.longitude)
    );
    setUseCustomPondInfo(hasCustom);
    setNoWaKontak(item.no_wa_kontak ?? '');
    setKecamatanKolam(item.kecamatan_kolam ?? activePokdakan.kecamatan);
    setDesaKolam(item.desa_kolam ?? '');
    setPondLat(item.latitude ?? activePokdakan.latitude ?? PURWAKARTA_CENTER[0]);
    setPondLng(item.longitude ?? activePokdakan.longitude ?? PURWAKARTA_CENTER[1]);

    setStockError(null);
    setUploadStatus(null);
    setAiNotice(null);
    setShowStockForm(true);
  };

  const handleCategorySwitch = (nextCategory: KategoriProdukEnum) => {
    setKategoriProduk(nextCategory);
    if (!editingItemId) {
      setUkuranIkan(nextCategory === 'Benih' ? '5-7 cm' : '8-10 ekor/kg');
    }
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStockError(null);
    setUploadStatus('Mengompresi gambar ke JPEG (maks. 1000px)...');
    try {
      const originalKb = Math.round(file.size / 1024);
      const result = await compressImageToJpeg(file, 1000, 0.78);
      const compressedKb = Math.max(1, Math.round(result.compressedBytes / 1024));
      setCompressedImage({
        blob: result.blob,
        dataUrl: result.dataUrl,
        info: `Terkompresi otomatis ${originalKb} KB -> ${compressedKb} KB (${result.width}x${result.height}px JPEG)`,
      });
      setUploadStatus(`Foto siap diunggah (${compressedKb} KB).`);
    } catch (err) {
      setUploadStatus(null);
      setStockError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    }
  };

  const buildAiContext = (): DescriptionContext => ({
    draft: keterangan,
    kategoriProduk,
    komoditas,
    komoditasLainnya,
    ukuran: ukuranIkan,
    jenisKolam: activePokdakan.jenis_kolam,
    kecamatan: useCustomPondInfo ? kecamatanKolam : activePokdakan.kecamatan,
    sertifikasi: activePokdakan.sertifikasi,
    namaKelompok: activePokdakan.nama_kelompok,
  });

  const handleGenerateAiDescription = async () => {
    setAiBusy(true);
    setAiNotice(null);
    const hasDraft = Boolean(keterangan.trim());

    try {
      const result = await requestAiStockDescription(buildAiContext());
      if (!result.fromFallback && result.description) {
        setKeterangan(result.description);
        setAiNotice({
          type: 'success',
          text:
            result.mode === 'refine'
              ? 'Catatan berhasil dirapikan dengan AI.'
              : 'Deskripsi otomatis berhasil dibuat dengan AI.',
        });
      } else if (!hasDraft && result.description) {
        setKeterangan(result.description);
        setAiNotice({
          type: 'fallback',
          text: 'Layanan AI sedang tidak tersedia, menggunakan templat deskripsi lokal.',
        });
      } else {
        setAiNotice({
          type: 'error',
          text: result.errorMessage || 'Layanan AI sedang tidak tersedia. Silakan simpan teks Anda.',
        });
      }
    } finally {
      setAiBusy(false);
    }
  };

  const handleSubmitStock = async (e: React.FormEvent) => {
    e.preventDefault();
    setStockError(null);

    const parsedQty = Number(estimasiJumlah);
    const validationErr = validateEtalaseInput({
      nama_pembudidaya: namaPembudidaya,
      kategori_produk: kategoriProduk,
      komoditas,
      komoditas_lainnya: komoditasLainnya,
      estimasi_tonase_kg: parsedQty,
      ukuran_ekor_per_kg: ukuranIkan,
      tanggal_perkiraan_panen: tanggalPanen,
    });
    if (validationErr) {
      setStockError(validationErr);
      return;
    }

    setStockBusy(true);
    try {
      let fotoUrl: string | null = existingFotoUrl;
      if (compressedImage) {
        setUploadStatus('Mengompresi & mengunggah foto...');
        fotoUrl = await uploadFishPhoto(activePokdakan.id, compressedImage);
      }

      let finalKeterangan = keterangan.trim();
      if (!finalKeterangan) {
        const autoRes = await requestAiStockDescription({
          ...buildAiContext(),
          draft: '',
        });
        finalKeterangan = autoRes.description.trim();
      }

      const cleanedPondWa =
        useCustomPondInfo && noWaKontak.trim() ? formatNomorWA(noWaKontak) : null;

      const payload = {
        nama_pembudidaya: namaPembudidaya.trim(),
        kategori_produk: kategoriProduk,
        komoditas,
        komoditas_lainnya: komoditas === 'Lainnya' ? komoditasLainnya.trim() : null,
        status_panen: statusPanen,
        estimasi_tonase_kg: parsedQty,
        ukuran_ekor_per_kg: ukuranIkan.trim(),
        harga_per_kg: hargaPerUnit ? Number(hargaPerUnit) : null,
        tanggal_perkiraan_panen: tanggalPanen,
        foto_url: fotoUrl,
        keterangan: finalKeterangan || null,
        no_wa_kontak: cleanedPondWa,
        kecamatan_kolam: useCustomPondInfo ? kecamatanKolam : null,
        desa_kolam: useCustomPondInfo && desaKolam.trim() ? desaKolam.trim() : null,
        latitude: useCustomPondInfo ? pondLat : activePokdakan.latitude,
        longitude: useCustomPondInfo ? pondLng : activePokdakan.longitude,
      };

      if (editingItemId) {
        await updateEtalase(editingItemId, payload);
      } else {
        await addEtalase({
          pokdakan_id: activePokdakan.id,
          ...payload,
        });
      }

      setEstimasiJumlah('');
      setHargaPerUnit('');
      setKeterangan('');
      setAiNotice(null);
      setCompressedImage(null);
      setUploadStatus(null);
      setEditingItemId(null);
      setShowStockForm(false);
    } catch (err) {
      setStockError(err instanceof Error ? err.message : 'Gagal menyimpan stok.');
    } finally {
      setUploadStatus(null);
      setStockBusy(false);
    }
  };

  const handleRefreshStock = async (itemId: string) => {
    setRefreshingId(itemId);
    setRefreshSuccessId(null);
    try {
      await updateEtalase(itemId, { updated_at: new Date().toISOString() });
      setRefreshSuccessId(itemId);
    } finally {
      setRefreshingId(null);
    }
  };

  const handleMarkSold = async (itemId: string) => {
    const target = myEtalase.find((e) => e.id === itemId);
    await updateEtalase(itemId, { status_panen: 'TERJUAL' });
    if (target) {
      await addHarvestLog({
        pokdakan_id: activePokdakan.id,
        nama_pembudidaya: target.nama_pembudidaya,
        kategori_produk: target.kategori_produk ?? 'Konsumsi',
        komoditas: target.komoditas,
        berat_terjual_kg: target.estimasi_tonase_kg,
        harga_jual_per_kg: target.harga_per_kg,
        tanggal_panen: new Date().toISOString().slice(0, 10),
        pembeli_tujuan: 'Penjualan Etalase MinaKarta',
      });
    }
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setLogMessage(null);
    const qty = Number(logJumlah);
    if (!Number.isFinite(qty) || qty <= 0) {
      setLogMessage(
        logKategori === 'Benih'
          ? 'Jumlah terjual harus lebih dari 0 Ekor.'
          : 'Berat terjual harus lebih dari 0 Kg.'
      );
      return;
    }
    if (!logPembeli.trim()) {
      setLogMessage('Pembeli atau tujuan pasar wajib diisi.');
      return;
    }

    await addHarvestLog({
      pokdakan_id: activePokdakan.id,
      nama_pembudidaya: (logPembudidaya || activePokdakan.nama_ketua).trim(),
      kategori_produk: logKategori,
      komoditas: logKomoditas,
      berat_terjual_kg: qty,
      harga_jual_per_kg: logHarga ? Number(logHarga) : null,
      tanggal_panen: logTanggal,
      pembeli_tujuan: logPembeli.trim(),
    });

    setLogJumlah('');
    setLogHarga('');
    setLogPembeli('');
    setLogMessage('Catatan realisasi panen berhasil disimpan.');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfStatus(null);
    const normalizedWa = formatNomorWA(profWa);
    setProfWa(normalizedWa);

    const err = validatePokdakanInput({
      nama_kelompok: profNama,
      nama_ketua: profKetua,
      no_wa: normalizedWa,
      kecamatan: profKecamatan,
      desa: profDesa,
      jenis_kolam: profKolam,
    });
    if (err) {
      setProfStatus(err);
      return;
    }

    await savePokdakanProfile(activePokdakan.id, {
      tipe_pelaku: profTipePelaku,
      nama_kelompok: profNama.trim(),
      nama_ketua: profKetua.trim(),
      no_wa: normalizedWa,
      kecamatan: profKecamatan,
      desa: profDesa.trim(),
      alamat_lengkap: profAlamatLengkap.trim() || null,
      tanggal_terdata: profTanggalTerdata || null,
      jenis_kolam: profKolam,
      sertifikasi: profSertifikasi,
      nomor_sertifikat:
        profSertifikasi !== 'Belum Ada' && profNomorSertifikat.trim()
          ? profNomorSertifikat.trim()
          : null,
      latitude: profLat,
      longitude: profLng,
    });
    setProfStatus('Profil kelompok, sertifikasi, dan lokasi peta berhasil diperbarui.');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header Summary */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-xs font-mono-tabular text-slate-500">
              {activePokdakan.kode_kelompok} · {activePokdakan.tipe_pelaku ?? 'Kelompok'} · Kec.{' '}
              {activePokdakan.kecamatan}
            </p>
            <CertificationBadge
              sertifikasi={activePokdakan.sertifikasi}
              nomorSertifikat={activePokdakan.nomor_sertifikat}
              showNumber
            />
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#133A2C]">
            Dasbor {activePokdakan.nama_kelompok}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E8F3E8] px-4 py-2.5 text-sm font-semibold text-[#133A2C] hover:bg-[#d8ecd9] whitespace-nowrap"
          >
            <QrCode className="h-4 w-4" aria-hidden="true" />
            <span>Kartu Profil &amp; QR Code</span>
          </button>
          <Link
            to={`/pokdakan/${activePokdakan.id}`}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap"
          >
            Lihat Halaman Publik
          </Link>
        </div>
      </div>

      {/* Inline PWA Install Banner inside Dashboard (auto-hides if already standalone/unsupported) */}
      <PWAInstallBanner variant="inline" />

      {/* Activation Status Banner when is_verified === false */}
      {!activePokdakan.is_verified && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold">Akun Menunggu Aktivasi Jejaring</p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-800">
              Anda sudah dapat mengisi dan mengelola stok panen di dasbor ini. Penawaran Anda
              akan otomatis tampil di Etalase Publik setelah pengurus jejaring memverifikasi
              profil kelompok Anda.
            </p>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Menu Dasbor Pembudidaya"
        className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-2xl border border-slate-200 bg-white p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stok'}
          onClick={() => setActiveTab('stok')}
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'stok'
              ? 'bg-[#133A2C] text-white'
              : 'text-slate-600 hover:bg-slate-50 hover:text-[#133A2C]'
          }`}
        >
          Update Stok Etalase ({myEtalase.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'realisasi'}
          onClick={() => setActiveTab('realisasi')}
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'realisasi'
              ? 'bg-[#133A2C] text-white'
              : 'text-slate-600 hover:bg-slate-50 hover:text-[#133A2C]'
          }`}
        >
          Catatan Realisasi Panen ({myLogs.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'profil'}
          onClick={() => setActiveTab('profil')}
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'profil'
              ? 'bg-[#133A2C] text-white'
              : 'text-slate-600 hover:bg-slate-50 hover:text-[#133A2C]'
          }`}
        >
          Profil, Sertifikasi &amp; Lokasi
        </button>
      </div>

      {/* TAB 1: Update Stok Etalase */}
      {activeTab === 'stok' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              Tambahkan atau perbarui stok Ikan Konsumsi (Kg) maupun Benih Ikan (Ekor). Foto
              otomatis dikompresi sebelum diunggah.
            </p>
            <button
              type="button"
              onClick={() => (showStockForm ? setShowStockForm(false) : openCreateForm())}
              className="inline-flex items-center gap-2 rounded-xl bg-[#133A2C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
            >
              <Plus className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
              <span>Tambah Info Stok / Jadwal Panen</span>
            </button>
          </div>

          {showStockForm && (
            <form
              onSubmit={handleSubmitStock}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-lg font-bold text-[#133A2C]">
                  {editingItemId
                    ? 'Edit Informasi Stok Etalase'
                    : 'Tambah Informasi Stok & Jadwal Panen'}
                </h2>
              </div>

              {/* Kategori Produk Selector at Top of Form */}
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Pilih Kategori Produk
                </p>
                <div
                  role="radiogroup"
                  aria-label="Kategori Produk"
                  className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1.5 max-w-md"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={kategoriProduk === 'Konsumsi'}
                    onClick={() => handleCategorySwitch('Konsumsi')}
                    className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold ${
                      kategoriProduk === 'Konsumsi'
                        ? 'bg-[#133A2C] text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FishSpeciesIcon kind="Nila" className="h-4 w-4" />
                    <span>Ikan Konsumsi</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={kategoriProduk === 'Benih'}
                    onClick={() => handleCategorySwitch('Benih')}
                    className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold ${
                      kategoriProduk === 'Benih'
                        ? 'bg-sky-700 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FishSpeciesIcon kind="Benih" className="h-4 w-4" />
                    <span>Benih Ikan</span>
                  </button>
                </div>
              </div>

              {stockError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {stockError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label
                    htmlFor="stok-pembudidaya"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Nama Pembudidaya / Pemilik Kolam <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="stok-pembudidaya"
                    type="text"
                    required
                    value={namaPembudidaya}
                    onChange={(e) => setNamaPembudidaya(e.target.value)}
                    placeholder={activePokdakan.nama_ketua}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="stok-komoditas"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Jenis Komoditas Ikan
                  </label>
                  <select
                    id="stok-komoditas"
                    value={komoditas}
                    onChange={(e) => setKomoditas(e.target.value as KomoditasEnum)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                  >
                    {KOMODITAS_LIST.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                {komoditas === 'Lainnya' && (
                  <div>
                    <label
                      htmlFor="stok-komoditas-lain"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Sebutkan Komoditas Lainnya
                    </label>
                    <input
                      id="stok-komoditas-lain"
                      type="text"
                      required
                      value={komoditasLainnya}
                      onChange={(e) => setKomoditasLainnya(e.target.value)}
                      placeholder="Contoh: Tawes / Sidat"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="stok-status"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Status Ketersediaan
                  </label>
                  <select
                    id="stok-status"
                    value={statusPanen}
                    onChange={(e) => setStatusPanen(e.target.value as StatusPanenEnum)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                  >
                    {STATUS_OPTIONS_FOR_FORM.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="stok-berat"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {kategoriProduk === 'Benih'
                      ? 'Estimasi Jumlah Stok (Ekor)'
                      : 'Estimasi Berat Panen (Kg)'}
                  </label>
                  <input
                    id="stok-berat"
                    type="number"
                    required
                    min={1}
                    value={estimasiJumlah}
                    onChange={(e) => setEstimasiJumlah(e.target.value)}
                    placeholder={
                      kategoriProduk === 'Benih' ? 'Contoh: 15000' : 'Contoh: 1500'
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular focus:border-[#133A2C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="stok-ukuran"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {kategoriProduk === 'Benih'
                      ? 'Ukuran Benih (Cm)'
                      : 'Ukuran Ikan (Ekor/Kg)'}
                  </label>
                  <input
                    id="stok-ukuran"
                    type="text"
                    required
                    value={ukuranIkan}
                    onChange={(e) => setUkuranIkan(e.target.value)}
                    placeholder={
                      kategoriProduk === 'Benih'
                        ? 'Contoh: 5-7 cm'
                        : 'Contoh: 8-10 ekor/kg'
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="stok-harga"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {kategoriProduk === 'Benih'
                      ? 'Estimasi Harga per Ekor (Rp)'
                      : 'Estimasi Harga per Kg (Rp)'}
                  </label>
                  <input
                    id="stok-harga"
                    type="number"
                    min={0}
                    value={hargaPerUnit}
                    onChange={(e) => setHargaPerUnit(e.target.value)}
                    placeholder={
                      kategoriProduk === 'Benih'
                        ? 'Contoh: 150'
                        : 'Kosongkan jika nego WA'
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular focus:border-[#133A2C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="stok-tanggal"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Tanggal Perkiraan Panen / Siap Kirim
                  </label>
                  <input
                    id="stok-tanggal"
                    type="date"
                    required
                    value={tanggalPanen}
                    onChange={(e) => setTanggalPanen(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular focus:border-[#133A2C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="stok-keterangan"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Keterangan Tambahan (Opsional)
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateAiDescription}
                      disabled={aiBusy || stockBusy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#133A2C]/20 bg-[#E8F3E8] px-2.5 py-1 text-xs font-semibold text-[#133A2C] transition-colors hover:bg-[#d8ebd8] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {aiBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#133A2C]" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                      )}
                      <span>{aiBusy ? 'Menyusun...' : 'Rapikan / Buat Otomatis dengan AI'}</span>
                    </button>
                  </div>
                  <textarea
                    id="stok-keterangan"
                    rows={3}
                    value={keterangan}
                    onChange={(e) => {
                      setKeterangan(e.target.value);
                      if (aiNotice) setAiNotice(null);
                    }}
                    placeholder={
                      kategoriProduk === 'Benih'
                        ? 'Misal: Tersedia oksigen packing untuk pengantaran jauh (atau biarkan kosong agar dibuat otomatis)'
                        : 'Misal: KJA zona bersih, siap angkut pagi/sore (atau biarkan kosong agar dibuat otomatis)'
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:bg-white focus:outline-none"
                  />
                  {aiNotice && (
                    <p
                      role="status"
                      className={`mt-1 text-xs font-medium ${
                        aiNotice.type === 'error'
                          ? 'text-amber-700'
                          : aiNotice.type === 'fallback'
                          ? 'text-slate-600'
                          : 'text-[#133A2C]'
                      }`}
                    >
                      {aiNotice.text}
                    </p>
                  )}
                </div>
              </div>

              {/* Optional Pond-Specific Location & WA Contact Collapsible */}
              <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-4">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-[#133A2C]">
                  <input
                    type="checkbox"
                    checked={useCustomPondInfo}
                    onChange={(e) => setUseCustomPondInfo(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#133A2C] focus:ring-[#133A2C]"
                  />
                  <span>Lokasi kolam atau nomor WA berbeda dari data utama kelompok?</span>
                </label>

                {useCustomPondInfo && (
                  <div className="space-y-4 border-t border-slate-200 pt-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label
                          htmlFor="stok-wa-kontak"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Nomor WA Pemilik Kolam
                        </label>
                        <input
                          id="stok-wa-kontak"
                          type="tel"
                          value={noWaKontak}
                          onChange={(e) => setNoWaKontak(e.target.value)}
                          onBlur={() =>
                            noWaKontak.trim() && setNoWaKontak(formatNomorWA(noWaKontak))
                          }
                          placeholder={activePokdakan.no_wa}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-mono-tabular focus:border-[#133A2C] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="stok-kecamatan-kolam"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Kecamatan Kolam
                        </label>
                        <select
                          id="stok-kecamatan-kolam"
                          value={kecamatanKolam}
                          onChange={(e) => setKecamatanKolam(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:outline-none"
                        >
                          {KECAMATAN_PURWAKARTA.map((kec) => (
                            <option key={kec} value={kec}>
                              {kec}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="stok-desa-kolam"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Desa Kolam
                        </label>
                        <input
                          id="stok-desa-kolam"
                          type="text"
                          value={desaKolam}
                          onChange={(e) => setDesaKolam(e.target.value)}
                          placeholder={activePokdakan.desa}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:outline-none"
                        />
                      </div>
                    </div>

                    <LokasiPetaPicker
                      latitude={pondLat}
                      longitude={pondLng}
                      onChange={(lat, lng) => {
                        setPondLat(lat);
                        setPondLng(lng);
                      }}
                      mapHeightClass="h-44"
                      inputId="stok-gps-coord"
                    />
                  </div>
                )}
              </div>

              {/* Automatic HTML5 Canvas Photo Compression Upload */}
              <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F8FAFC] p-4">
                <label
                  htmlFor="stok-foto"
                  className="flex cursor-pointer flex-col items-center gap-2 text-center"
                >
                  <ImagePlus className="h-6 w-6 text-[#133A2C]" aria-hidden="true" />
                  <span className="text-sm font-semibold text-[#133A2C]">
                    Unggah Foto Ikan (Kompresi Otomatis maks. 1000px, JPEG &lt; 250 KB)
                  </span>
                  <span className="text-xs text-slate-500">
                    Menghemat kuota saat unggah dari area kolam / KJA
                  </span>
                  <input
                    id="stok-foto"
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="sr-only"
                  />
                </label>

                {uploadStatus && (
                  <p
                    role="status"
                    className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-[#133A2C]"
                  >
                    {stockBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                    <span>{uploadStatus}</span>
                  </p>
                )}

                {compressedImage && (
                  <div className="mt-4 flex flex-col sm:flex-row items-center gap-4 border-t border-slate-200 pt-3">
                    <img
                      src={compressedImage.dataUrl}
                      alt="Pratinjau foto ikan terkompresi"
                      className="h-20 w-28 rounded-xl object-cover border border-slate-200"
                    />
                    <p className="text-xs font-medium text-[#133A2C]">{compressedImage.info}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowStockForm(false);
                    setEditingItemId(null);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={stockBusy}
                  className="rounded-xl bg-[#133A2C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b] disabled:opacity-50"
                >
                  {stockBusy
                    ? uploadStatus || 'Menyimpan...'
                    : editingItemId
                      ? 'Perbarui Stok Etalase'
                      : 'Simpan ke Etalase'}
                </button>
              </div>
            </form>
          )}

          {/* List of Member Stocks */}
          <div className="space-y-3">
            {myEtalase.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                Belum ada stok yang ditambahkan. Klik tombol di atas untuk menayangkan jadwal
                panen pertama Anda.
              </div>
            ) : (
              myEtalase.map((item) => {
                const category = item.kategori_produk ?? 'Konsumsi';
                const isStale =
                  item.status_panen !== 'TERJUAL' && isStockStaleOver14Days(item.updated_at);
                const isRefreshing = refreshingId === item.id;
                const justRefreshed = refreshSuccessId === item.id;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusLabel status={item.status_panen} />
                        <span
                          className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-semibold ${
                            category === 'Benih'
                              ? 'bg-sky-50 text-sky-800 border border-sky-200'
                              : 'bg-[#E8F3E8] text-[#133A2C] border border-[#133A2C]/15'
                          }`}
                        >
                          {category}
                        </span>
                        <span className="text-xs text-slate-500">
                          {formatRelativeUpdate(item.updated_at)}
                        </span>
                        {isStale && (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                            <AlertTriangle className="h-3 w-3 text-amber-600" aria-hidden="true" />
                            <span>Info &gt; 2 minggu lalu</span>
                          </span>
                        )}
                        {justRefreshed && (
                          <span className="text-[11px] font-semibold text-[#16A34A]">
                            Diperbarui!
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-[#133A2C]">
                        {item.komoditas === 'Lainnya' && item.komoditas_lainnya
                          ? item.komoditas_lainnya
                          : item.komoditas}{' '}
                        · {item.ukuran_ekor_per_kg}
                      </h3>
                      <p className="text-sm text-slate-600 font-mono-tabular">
                        {formatStockQuantity(item.estimasi_tonase_kg, category)} ·{' '}
                        {formatHargaPerUnit(item.harga_per_kg, category)} · Perkiraan panen{' '}
                        {formatTanggalPanen(item.tanggal_perkiraan_panen)}
                      </p>
                      <p className="text-xs text-slate-500">
                        Pemilik: {item.nama_pembudidaya}
                        {item.kecamatan_kolam ? ` · Kec. ${item.kecamatan_kolam}` : ''}
                        {item.no_wa_kontak ? ` · WA ${item.no_wa_kontak}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.status_panen !== 'TERJUAL' && (
                        <button
                          type="button"
                          disabled={isRefreshing}
                          onClick={() => handleRefreshStock(item.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-[#E8F3E8] px-3 py-2 text-xs font-semibold text-[#133A2C] hover:bg-[#d8ecd9] disabled:opacity-50 whitespace-nowrap"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                          />
                          <span>
                            {isRefreshing ? 'Memperbarui...' : 'Perpanjang / Masih Tersedia'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      {item.status_panen !== 'SIAP_PANEN' && item.status_panen !== 'TERJUAL' && (
                        <button
                          type="button"
                          onClick={() => updateEtalase(item.id, { status_panen: 'SIAP_PANEN' })}
                          className="rounded-xl border border-[#22C55E]/40 bg-[#E8F3E8] px-3 py-2 text-xs font-semibold text-[#133A2C] hover:bg-[#d8ecd9] whitespace-nowrap"
                        >
                          Tandai Siap Panen
                        </button>
                      )}
                      {item.status_panen !== 'TERJUAL' && (
                        <button
                          type="button"
                          onClick={() => handleMarkSold(item.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#133A2C]" aria-hidden="true" />
                          <span>Tandai Terjual</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeEtalase(item.id)}
                        aria-label={`Hapus stok ${item.komoditas}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Catatan Realisasi Panen & Ekspor CSV */}
      {activeTab === 'realisasi' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              Catat hasil penjualan Ikan Konsumsi (Kg) atau Benih (Ekor) dan unduh laporan CSV
              kapan saja.
            </p>
            <button
              type="button"
              onClick={() =>
                exportHarvestLogsCsv(
                  myLogs,
                  pokdakanMap,
                  `panen-${activePokdakan.kode_kelompok.toLowerCase()}.csv`
                )
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Ekspor CSV</span>
            </button>
          </div>

          <form
            onSubmit={handleAddLog}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <h2 className="text-base font-bold text-[#133A2C]">
              Catat Terjual / Realisasi Panen Baru
            </h2>

            {/* Kategori Produk Toggle for Log Form */}
            <div
              role="radiogroup"
              aria-label="Kategori Produk Realisasi"
              className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 max-w-md"
            >
              <button
                type="button"
                role="radio"
                aria-checked={logKategori === 'Konsumsi'}
                onClick={() => setLogKategori('Konsumsi')}
                className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold ${
                  logKategori === 'Konsumsi'
                    ? 'bg-[#133A2C] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Ikan Konsumsi (Kg)
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={logKategori === 'Benih'}
                onClick={() => setLogKategori('Benih')}
                className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold ${
                  logKategori === 'Benih'
                    ? 'bg-sky-700 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Benih Ikan (Ekor)
              </button>
            </div>

            {logMessage && (
              <p className="rounded-xl bg-[#E8F3E8] px-4 py-2.5 text-xs font-semibold text-[#133A2C]">
                {logMessage}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor="log-pembudidaya"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nama Pembudidaya
                </label>
                <input
                  id="log-pembudidaya"
                  type="text"
                  required
                  value={logPembudidaya}
                  onChange={(e) => setLogPembudidaya(e.target.value)}
                  placeholder={activePokdakan.nama_ketua}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="log-komoditas"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Komoditas
                </label>
                <select
                  id="log-komoditas"
                  value={logKomoditas}
                  onChange={(e) => setLogKomoditas(e.target.value as KomoditasEnum)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
                >
                  {KOMODITAS_LIST.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="log-berat" className="block text-xs font-semibold text-slate-700">
                  {logKategori === 'Benih'
                    ? 'Jumlah Terjual (Ekor)'
                    : 'Berat Terjual (Kg)'}
                </label>
                <input
                  id="log-berat"
                  type="number"
                  required
                  min={1}
                  value={logJumlah}
                  onChange={(e) => setLogJumlah(e.target.value)}
                  placeholder={logKategori === 'Benih' ? '15000' : '1200'}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="log-harga" className="block text-xs font-semibold text-slate-700">
                  {logKategori === 'Benih'
                    ? 'Harga Jual per Ekor (Rp, Opsional)'
                    : 'Harga Jual per Kg (Rp, Opsional)'}
                </label>
                <input
                  id="log-harga"
                  type="number"
                  min={0}
                  value={logHarga}
                  onChange={(e) => setLogHarga(e.target.value)}
                  placeholder={logKategori === 'Benih' ? '150' : '28000'}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label
                  htmlFor="log-tanggal"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Tanggal Panen
                </label>
                <input
                  id="log-tanggal"
                  type="date"
                  required
                  value={logTanggal}
                  onChange={(e) => setLogTanggal(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label
                  htmlFor="log-pembeli"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Pembeli / Tujuan Pasar
                </label>
                <input
                  id="log-pembeli"
                  type="text"
                  required
                  value={logPembeli}
                  onChange={(e) => setLogPembeli(e.target.value)}
                  placeholder="Contoh: Pasar Induk / Bandar Lokal"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-xl bg-[#133A2C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b]"
              >
                Catat Realisasi Panen
              </button>
            </div>
          </form>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {myLogs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Belum ada catatan panen tersimpan.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Tanggal</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Komoditas</th>
                      <th className="px-4 py-3">Pembudidaya</th>
                      <th className="px-4 py-3 text-right">Jumlah Terjual</th>
                      <th className="px-4 py-3 text-right">Harga Satuan</th>
                      <th className="px-4 py-3">Pembeli / Tujuan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myLogs.map((log) => {
                      const cat = log.kategori_produk ?? 'Konsumsi';
                      return (
                        <tr key={log.id}>
                          <td className="px-4 py-3 font-mono-tabular whitespace-nowrap">
                            {formatTanggalPanen(log.tanggal_panen)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span
                              className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-semibold ${
                                cat === 'Benih'
                                  ? 'bg-sky-50 text-sky-800'
                                  : 'bg-[#E8F3E8] text-[#133A2C]'
                              }`}
                            >
                              {cat}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#133A2C]">{log.komoditas}</td>
                          <td className="px-4 py-3 text-slate-600">{log.nama_pembudidaya}</td>
                          <td className="px-4 py-3 text-right font-semibold font-mono-tabular whitespace-nowrap">
                            {formatStockQuantity(log.berat_terjual_kg, cat)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-tabular whitespace-nowrap">
                            {formatHargaPerUnit(log.harga_jual_per_kg, cat)}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{log.pembeli_tujuan}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Profil Kelompok, Sertifikasi & Koordinat (3-Col Responsive Grid + Map Picker + QR Card) */}
      {activeTab === 'profil' && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#133A2C]">
                Profil, Sertifikasi &amp; Titik Lokasi Pokdakan
              </h2>
              <p className="text-xs text-slate-500">
                Perbarui identitas usaha, kontak WhatsApp utama, sertifikasi CPIB/CBIB, dan titik
                koordinat peta.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#133A2C]/25 bg-[#E8F3E8] px-4 py-2 text-xs font-semibold text-[#133A2C] hover:bg-[#d8ecd9] whitespace-nowrap self-start sm:self-auto"
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              <span>Kartu Profil &amp; QR Code</span>
            </button>
          </div>

          {profStatus && (
            <p className="rounded-xl bg-[#E8F3E8] px-4 py-2.5 text-xs font-semibold text-[#133A2C]">
              {profStatus}
            </p>
          )}

          {/* Identitas Usaha (3 Kolom) */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="prof-tipe" className="block text-xs font-semibold text-slate-700">
                Kategori Usaha
              </label>
              <select
                id="prof-tipe"
                value={profTipePelaku}
                onChange={(e) => setProfTipePelaku(e.target.value as TipePelakuEnum)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              >
                <option value="Kelompok">Kelompok (Pokdakan / UPR)</option>
                <option value="Perorangan">Perorangan / Usaha Mandiri</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-nama" className="block text-xs font-semibold text-slate-700">
                {profTipePelaku === 'Kelompok'
                  ? 'Nama Kelompok / Pokdakan'
                  : 'Nama Usaha Mandiri'}{' '}
                <span className="text-red-600">*</span>
              </label>
              <input
                id="prof-nama"
                type="text"
                required
                value={profNama}
                onChange={(e) => setProfNama(e.target.value)}
                placeholder={
                  profTipePelaku === 'Kelompok'
                    ? 'Contoh: Mulya Berkah Citarum'
                    : 'Contoh: Mina Jaya Farm'
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prof-ketua" className="block text-xs font-semibold text-slate-700">
                Nama Pengelola / Ketua <span className="text-red-600">*</span>
              </label>
              <input
                id="prof-ketua"
                type="text"
                required
                value={profKetua}
                onChange={(e) => setProfKetua(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Wilayah, Tanggal & Kontak (3 Kolom + 3 Kolom) */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="prof-kec" className="block text-xs font-semibold text-slate-700">
                Kecamatan <span className="text-red-600">*</span>
              </label>
              <select
                id="prof-kec"
                value={profKecamatan}
                onChange={(e) => setProfKecamatan(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              >
                {KECAMATAN_PURWAKARTA.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prof-desa" className="block text-xs font-semibold text-slate-700">
                Desa / Kelurahan <span className="text-red-600">*</span>
              </label>
              <input
                id="prof-desa"
                type="text"
                required
                value={profDesa}
                onChange={(e) => setProfDesa(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="prof-tanggal" className="block text-xs font-semibold text-slate-700">
                Tanggal Terdata
              </label>
              <input
                id="prof-tanggal"
                type="date"
                value={profTanggalTerdata}
                onChange={(e) => setProfTanggalTerdata(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular"
              />
            </div>
          </div>

          {/* Sertifikasi, Jenis Wadah & WA (2+2 / 3 Kolom) */}
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label htmlFor="prof-wa" className="block text-xs font-semibold text-slate-700">
                No. WhatsApp Utama <span className="text-red-600">*</span>
              </label>
              <input
                id="prof-wa"
                type="tel"
                required
                value={profWa}
                onChange={(e) => setProfWa(e.target.value)}
                onBlur={() => profWa.trim() && setProfWa(formatNomorWA(profWa))}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label htmlFor="prof-kolam" className="block text-xs font-semibold text-slate-700">
                Jenis Wadah Budidaya
              </label>
              <select
                id="prof-kolam"
                value={profKolam}
                onChange={(e) => setProfKolam(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              >
                {JENIS_KOLAM_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="prof-sertifikasi"
                className="block text-xs font-semibold text-slate-700"
              >
                Sertifikasi Mutu (Opsional)
              </label>
              <select
                id="prof-sertifikasi"
                value={profSertifikasi}
                onChange={(e) => setProfSertifikasi(e.target.value as SertifikasiEnum)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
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
                htmlFor="prof-no-sertifikat"
                className="block text-xs font-semibold text-slate-700"
              >
                Nomor Sertifikat (Opsional)
              </label>
              <input
                id="prof-no-sertifikat"
                type="text"
                disabled={profSertifikasi === 'Belum Ada'}
                value={profNomorSertifikat}
                onChange={(e) => setProfNomorSertifikat(e.target.value)}
                placeholder={
                  profSertifikasi === 'Belum Ada'
                    ? 'Pilih CPIB/CBIB terlebih dahulu'
                    : 'Contoh: CBIB-PWK-2026-014'
                }
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
          </div>

          {/* Alamat Lokasi Lengkap */}
          <div>
            <label htmlFor="prof-alamat" className="block text-xs font-semibold text-slate-700">
              Alamat Lokasi Lengkap
            </label>
            <input
              id="prof-alamat"
              type="text"
              value={profAlamatLengkap}
              onChange={(e) => setProfAlamatLengkap(e.target.value)}
              placeholder="Kampung, RT/RW, patokan jalan..."
              className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Peta & Koordinat (7:5 Split) */}
          <div className="border-t border-slate-100 pt-4">
            <LokasiPetaPicker
              latitude={profLat}
              longitude={profLng}
              onChange={(lat, lng) => {
                setProfLat(lat);
                setProfLng(lng);
              }}
              inputId="prof-gps-coord"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="rounded-xl bg-[#133A2C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b]"
            >
              Simpan Perubahan Profil
            </button>
          </div>
        </form>
      )}

      {/* Modal Kartu Profil Digital & QR Code */}
      <KartuQRPokdakan
        pokdakan={activePokdakan}
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
      />
    </div>
  );
}
