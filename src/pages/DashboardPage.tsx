import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Award,
  Camera,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CertificationBadge } from '../components/CertificationBadge';
import { FishSpeciesIcon } from '../components/FishSpeciesIcons';
import { KartuQRPokdakan } from '../components/KartuQRPokdakan';
import { LokasiPetaPicker } from '../components/LokasiPetaPicker';
import { PosterStatusWAModal } from '../components/PosterStatusWAModal';
import { PWAInstallBanner } from '../components/PWAInstallBanner';
import { StatusLabel } from '../components/StatusLabel';
import { getDesaByKecamatan } from '../constants/wilayah';
import { useMinaKarta } from '../context/MinaKartaContext';
import {
  calculateProfileCompleteness,
  formatHargaPerUnit,
  formatRelativeUpdate,
  formatStockQuantity,
  formatTanggalPanen,
  isPokdakanActivelyUpdating,
  validateEtalaseInput,
  validatePokdakanInput,
} from '../lib/aquaculture';
import {
  FASILITAS_OPTIONS,
  JENIS_KOLAM_OPTIONS,
  KECAMATAN_PURWAKARTA,
  KOMODITAS_LIST,
  KOMODITAS_UTAMA_OPTIONS,
  PURWAKARTA_CENTER,
  SEGMEN_USAHA_OPTIONS,
  SERTIFIKASI_OPTIONS,
} from '../lib/constants';
import {
  exportHarvestLogsCsv,
  STATUS_OPTIONS_FOR_FORM,
  uploadFishPhoto,
  uploadPokdakanProfilePhoto,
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

function shiftIsoDateDays(dateStr: string, daysToAdd: number): string {
  const base = new Date(dateStr);
  const target = Number.isNaN(base.getTime()) ? new Date() : base;
  target.setDate(target.getDate() + daysToAdd);
  return target.toISOString().slice(0, 10);
}

function toggleArrayValue(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}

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
  const [posterItem, setPosterItem] = useState<EtalaseProduksi | null>(null);

  // Partial vs Full Harvest Modal State
  const [sellTargetItem, setSellTargetItem] = useState<EtalaseProduksi | null>(null);
  const [sellMode, setSellMode] = useState<'habis' | 'sebagian'>('habis');
  const [sellAmount, setSellAmount] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [sellDate, setSellDate] = useState(new Date().toISOString().slice(0, 10));
  const [sellBuyer, setSellBuyer] = useState('Penjualan Etalase MinaKarta');
  const [sellError, setSellError] = useState<string | null>(null);
  const [sellBusy, setSellBusy] = useState(false);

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

  // Realisasi Panen Standalone Log Form State
  const [logKategori, setLogKategori] = useState<KategoriProdukEnum>('Konsumsi');
  const [logPembudidaya, setLogPembudidaya] = useState(activePokdakan?.nama_ketua ?? '');
  const [logKomoditas, setLogKomoditas] = useState<KomoditasEnum>('Nila');
  const [logJumlah, setLogJumlah] = useState('');
  const [logHarga, setLogHarga] = useState('');
  const [logTanggal, setLogTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [logPembeli, setLogPembeli] = useState('');
  const [logMessage, setLogMessage] = useState<string | null>(null);

  // Profile Edit State (with photo upload + capacity & segments enrichment)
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

  // Enriched Profile Fields
  const [profFotoUrl, setProfFotoUrl] = useState<string | null>(
    activePokdakan?.foto_profil_url ?? null
  );
  const [profFotoUploading, setProfFotoUploading] = useState(false);
  const [profFotoFeedback, setProfFotoFeedback] = useState<string | null>(null);
  const [profSegmenUsaha, setProfSegmenUsaha] = useState<string[]>(
    activePokdakan?.segmen_usaha ?? []
  );
  const [profKomoditasUtama, setProfKomoditasUtama] = useState<string[]>(
    activePokdakan?.komoditas_utama ?? []
  );
  const [profJumlahWadah, setProfJumlahWadah] = useState<string>(
    activePokdakan?.jumlah_wadah ? String(activePokdakan.jumlah_wadah) : ''
  );
  const [profLuasArea, setProfLuasArea] = useState<string>(
    activePokdakan?.luas_area_m2 ? String(activePokdakan.luas_area_m2) : ''
  );
  const [profKapasitasProduksi, setProfKapasitasProduksi] = useState(
    activePokdakan?.kapasitas_produksi ?? ''
  );
  const [profFasilitas, setProfFasilitas] = useState<string[]>(
    activePokdakan?.fasilitas ?? []
  );

  const [profStatus, setProfStatus] = useState<string | null>(null);
  const [profBusy, setProfBusy] = useState(false);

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
    setProfFotoUrl(activePokdakan.foto_profil_url ?? null);
    setProfSegmenUsaha(activePokdakan.segmen_usaha ?? []);
    setProfKomoditasUtama(activePokdakan.komoditas_utama ?? []);
    setProfJumlahWadah(
      activePokdakan.jumlah_wadah ? String(activePokdakan.jumlah_wadah) : ''
    );
    setProfLuasArea(
      activePokdakan.luas_area_m2 ? String(activePokdakan.luas_area_m2) : ''
    );
    setProfKapasitasProduksi(activePokdakan.kapasitas_produksi ?? '');
    setProfFasilitas(activePokdakan.fasilitas ?? []);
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

  const profDesaOptions = useMemo(() => {
    const base = getDesaByKecamatan(profKecamatan);
    if (profDesa && !base.includes(profDesa)) {
      return [profDesa, ...base];
    }
    return base;
  }, [profKecamatan, profDesa]);

  const pondDesaOptions = useMemo(() => {
    const base = getDesaByKecamatan(kecamatanKolam);
    if (desaKolam && !base.includes(desaKolam)) {
      return [desaKolam, ...base];
    }
    return base;
  }, [kecamatanKolam, desaKolam]);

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

  const completeness = calculateProfileCompleteness(activePokdakan);
  const profileComplete = completeness.isComplete;
  const activelyUpdating = isPokdakanActivelyUpdating(activePokdakan.id, etalaseList);
  const activeStockCount = myEtalase.filter((e) => e.status_panen !== 'TERJUAL').length;

  const openProfileSectionFromShortcut = () => {
    setActiveTab('profil');
    requestAnimationFrame(() => {
      document.getElementById('profil-form-top')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    });
  };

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
    setDesaKolam(activePokdakan.desa);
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
    setDesaKolam(item.desa_kolam ?? activePokdakan.desa);
    setPondLat(item.latitude ?? activePokdakan.latitude ?? PURWAKARTA_CENTER[0]);
    setPondLng(item.longitude ?? activePokdakan.longitude ?? PURWAKARTA_CENTER[1]);

    setStockError(null);
    setUploadStatus(null);
    setAiNotice(null);
    setShowStockForm(true);
  };

  const openDuplicateForm = (item: EtalaseProduksi) => {
    setEditingItemId(null);
    setKategoriProduk(item.kategori_produk ?? 'Konsumsi');
    setNamaPembudidaya(item.nama_pembudidaya);
    setKomoditas(item.komoditas);
    setKomoditasLainnya(item.komoditas_lainnya ?? '');
    setStatusPanen('ESTIMASI_PANEN');
    setEstimasiJumlah(String(item.estimasi_tonase_kg));
    setUkuranIkan(item.ukuran_ekor_per_kg);
    setHargaPerUnit(item.harga_per_kg ? String(item.harga_per_kg) : '');
    setTanggalPanen(shiftIsoDateDays(item.tanggal_perkiraan_panen, 90));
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
    setDesaKolam(item.desa_kolam ?? activePokdakan.desa);
    setPondLat(item.latitude ?? activePokdakan.latitude ?? PURWAKARTA_CENTER[0]);
    setPondLng(item.longitude ?? activePokdakan.longitude ?? PURWAKARTA_CENTER[1]);

    setStockError(null);
    setUploadStatus(null);
    setAiNotice({
      type: 'success',
      text: 'Data diduplikasi untuk siklus berikutnya (+90 hari). Sesuaikan tanggal atau tonase lalu simpan.',
    });
    setShowStockForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const handleProfilePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfFotoFeedback(null);
    setProfStatus(null);
    setProfFotoUploading(true);

    try {
      const result = await compressImageToJpeg(file, 1000, 0.8);
      const compressedKb = Math.max(1, Math.round(result.compressedBytes / 1024));
      const newUrl = await uploadPokdakanProfilePhoto(
        activePokdakan.id,
        result,
        activePokdakan.foto_profil_url ?? profFotoUrl
      );
      setProfFotoUrl(newUrl);
      await savePokdakanProfile(activePokdakan.id, { foto_profil_url: newUrl });
      setProfFotoFeedback(
        `Foto lokasi berhasil diperbarui (${compressedKb} KB) dan file lama otomatis dibersihkan.`
      );
    } catch (err) {
      setProfFotoFeedback(
        err instanceof Error ? err.message : 'Gagal mengunggah foto profil kelompok.'
      );
    } finally {
      setProfFotoUploading(false);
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

  const openSellModal = (item: EtalaseProduksi) => {
    setSellTargetItem(item);
    setSellMode('habis');
    setSellAmount(String(item.estimasi_tonase_kg));
    setSellPrice(item.harga_per_kg ? String(item.harga_per_kg) : '');
    setSellDate(new Date().toISOString().slice(0, 10));
    setSellBuyer('Penjualan Etalase MinaKarta');
    setSellError(null);
  };

  const handleSubmitSellModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellTargetItem) return;
    setSellError(null);

    const cat = sellTargetItem.kategori_produk ?? 'Konsumsi';
    const unitLabel = cat === 'Benih' ? 'Ekor' : 'Kg';
    const parsedSold = Number(sellAmount);

    if (!Number.isFinite(parsedSold) || parsedSold <= 0) {
      setSellError(`Jumlah terjual harus lebih dari 0 ${unitLabel}.`);
      return;
    }

    if (sellMode === 'sebagian' && parsedSold >= sellTargetItem.estimasi_tonase_kg) {
      setSellError(
        `Untuk Panen Sebagian, jumlah terjual harus kurang dari total stok (${formatStockQuantity(sellTargetItem.estimasi_tonase_kg, cat)}). Gunakan opsi "Terjual Habis" jika seluruh stok habis.`
      );
      return;
    }

    if (!sellBuyer.trim()) {
      setSellError('Pembeli / tujuan pasar wajib diisi.');
      return;
    }

    setSellBusy(true);
    try {
      if (sellMode === 'habis') {
        await updateEtalase(sellTargetItem.id, { status_panen: 'TERJUAL' });
      } else {
        const sisaStok = Number((sellTargetItem.estimasi_tonase_kg - parsedSold).toFixed(2));
        await updateEtalase(sellTargetItem.id, { estimasi_tonase_kg: sisaStok });
      }

      await addHarvestLog({
        pokdakan_id: activePokdakan.id,
        nama_pembudidaya: sellTargetItem.nama_pembudidaya,
        kategori_produk: cat,
        komoditas: sellTargetItem.komoditas,
        berat_terjual_kg: parsedSold,
        harga_jual_per_kg: sellPrice ? Number(sellPrice) : null,
        tanggal_panen: sellDate,
        pembeli_tujuan: sellBuyer.trim(),
      });

      setSellTargetItem(null);
    } catch (err) {
      setSellError(err instanceof Error ? err.message : 'Gagal mencatat realisasi panen.');
    } finally {
      setSellBusy(false);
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

    setProfBusy(true);
    try {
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
        foto_profil_url: profFotoUrl,
        segmen_usaha: profSegmenUsaha,
        komoditas_utama: profKomoditasUtama,
        jumlah_wadah: profJumlahWadah ? Number(profJumlahWadah) : null,
        luas_area_m2: profLuasArea ? Number(profLuasArea) : null,
        kapasitas_produksi: profKapasitasProduksi.trim() || null,
        fasilitas: profFasilitas,
      });
      setProfStatus(
        'Profil kelompok, foto, kapasitas usaha, sertifikasi, dan lokasi peta berhasil diperbarui.'
      );
    } catch (saveErr) {
      setProfStatus(
        saveErr instanceof Error ? saveErr.message : 'Gagal memperbarui profil kelompok.'
      );
    } finally {
      setProfBusy(false);
    }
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

      {/* Kartu Progress Persentase Kelengkapan Profil (0% - 100%) */}
      {completeness.percentage < 100 ? (
        <section
          aria-label="Kelengkapan Profil Pembudidaya"
          className="rounded-3xl border border-emerald-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold text-[#133A2C]">
                Lengkapi Profil untuk Meraih Lencana Kepercayaan Pembeli
              </p>
              <h2 className="mt-0.5 text-2xl sm:text-3xl font-extrabold text-[#133A2C] font-mono-tabular">
                Kelengkapan Profil: {completeness.percentage}%
              </h2>
            </div>
            <button
              type="button"
              onClick={openProfileSectionFromShortcut}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl bg-[#133A2C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
            >
              <span>Lengkapi Sekarang</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
            </button>
          </div>

          <div
            role="progressbar"
            aria-valuenow={completeness.percentage}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Kelengkapan profil ${completeness.percentage} persen`}
            className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#133A2C] to-[#22C55E] transition-all duration-300"
              style={{ width: `${completeness.percentage}%` }}
            />
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-600 mb-2">
              Klik item yang belum lengkap untuk langsung menuju pengisian:
            </p>
            <div className="flex flex-wrap gap-2">
              {completeness.missingItems.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={openProfileSectionFromShortcut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-[#E8F3E8] px-3 py-2 text-xs font-semibold text-[#133A2C] transition-colors hover:bg-[#d5ebd6]"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-[#E8F3E8] px-5 py-3.5 text-sm text-[#133A2C]"
        >
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-[#16A34A] shrink-0" aria-hidden="true" />
            <p className="text-xs sm:text-sm font-medium">
              <strong className="font-bold">Selamat! Profil Anda telah lengkap 100%.</strong>{' '}
              Lencana hijau &ldquo;Profil Lengkap 100%&rdquo; kini aktif di direktori dan etalase
              publik.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3 py-1 text-xs font-bold text-white whitespace-nowrap">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Profil Lengkap 100%</span>
          </span>
        </div>
      )}

      {/* Private Activity Stats & Automatic Badges Strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs">
          <p className="text-xs text-slate-500">Halaman Profil Dilihat</p>
          <p className="mt-1 flex items-center gap-2 text-xl font-extrabold text-[#133A2C] font-mono-tabular">
            <Eye className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            <span>{activePokdakan.jumlah_dilihat ?? 0} kali</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs">
          <p className="text-xs text-slate-500">Penawaran Stok Aktif</p>
          <p className="mt-1 text-xl font-extrabold text-[#133A2C] font-mono-tabular">
            {activeStockCount} stok
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs">
          <p className="text-xs text-slate-500">Catatan Panen Terjual</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900 font-mono-tabular">
            {myLogs.length} catatan
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs flex flex-col justify-center gap-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Award
              className={`h-4 w-4 ${profileComplete ? 'text-[#16A34A]' : 'text-amber-500'}`}
              aria-hidden="true"
            />
            <span className={profileComplete ? 'text-[#133A2C]' : 'text-amber-800'}>
              {profileComplete
                ? 'Profil Lengkap 100%'
                : `Kelengkapan Profil ${completeness.percentage}%`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <CheckCircle2
              className={`h-4 w-4 ${activelyUpdating ? 'text-[#16A34A]' : 'text-slate-400'}`}
              aria-hidden="true"
            />
            <span className={activelyUpdating ? 'text-[#133A2C]' : 'text-slate-500'}>
              {activelyUpdating ? 'Lencana: Aktif Update' : 'Perbarui stok rutin'}
            </span>
          </div>
        </div>
      </div>

      {/* Inline PWA Install Banner inside Dashboard */}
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
          Profil Kelompok, Foto &amp; Kapasitas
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

              {/* Kategori Produk Selector */}
              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Pilih Kategori Produk</p>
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
                    placeholder={kategoriProduk === 'Benih' ? 'Contoh: 15000' : 'Contoh: 1500'}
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
                      kategoriProduk === 'Benih' ? 'Contoh: 5-7 cm' : 'Contoh: 8-10 ekor/kg'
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
                      kategoriProduk === 'Benih' ? 'Contoh: 150' : 'Kosongkan jika nego WA'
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

              {/* Optional Pond-Specific Location & WA Contact */}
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
                          onChange={(e) => {
                            const nextKec = e.target.value;
                            setKecamatanKolam(nextKec);
                            setDesaKolam(getDesaByKecamatan(nextKec)[0] ?? '');
                          }}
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
                        <select
                          id="stok-desa-kolam"
                          value={desaKolam}
                          onChange={(e) => setDesaKolam(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-[#133A2C] focus:outline-none"
                        >
                          <option value="">Pilih Desa / Kelurahan</option>
                          {pondDesaOptions.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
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
                    className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center lg:justify-between"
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
                          onClick={() => setPosterItem(item)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#133A2C]/25 bg-[#133A2C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
                        >
                          <Share2 className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                          <span>Buat Poster Status WA</span>
                        </button>
                      )}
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
                        onClick={() => openDuplicateForm(item)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Duplikat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      {item.status_panen !== 'TERJUAL' && (
                        <button
                          type="button"
                          onClick={() => openSellModal(item)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#133A2C]" aria-hidden="true" />
                          <span>Catat Terjual</span>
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
                  {logKategori === 'Benih' ? 'Jumlah Terjual (Ekor)' : 'Berat Terjual (Kg)'}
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

      {/* TAB 3: Profil Kelompok, Foto Lokasi + Auto-Delete, Kapasitas & Koordinat */}
      {activeTab === 'profil' && (
        <form
          id="profil-form-top"
          onSubmit={handleSaveProfile}
          className="scroll-mt-20 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#133A2C]">
                Profil, Foto Lokasi, Kapasitas &amp; Titik Peta Pokdakan
              </h2>
              <p className="text-xs text-slate-500">
                Lengkapi foto kolam, segmen usaha, kapasitas, sertifikasi CPIB/CBIB, dan titik
                koordinat untuk mendapatkan lencana &ldquo;Profil Lengkap&rdquo;.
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

          {/* Foto Lokasi / Identitas Kelompok Upload + Auto-Delete Old File */}
          <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative h-28 w-full sm:w-44 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-[#133A2C] to-[#1e5943] flex items-center justify-center text-white">
                {profFotoUrl ? (
                  <img
                    src={profFotoUrl}
                    alt={`Foto lokasi ${activePokdakan.nama_kelompok}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-center px-3">
                    <Camera className="h-6 w-6 text-[#4ade80]" aria-hidden="true" />
                    <span className="text-[11px] font-medium text-emerald-100">
                      Belum ada foto lokasi
                    </span>
                  </div>
                )}
              </div>
              <div className="flex-1 space-y-2">
                <p className="text-sm font-bold text-[#133A2C]">
                  Foto Lokasi / Identitas Kelompok
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tampil sebagai gambar utama di Direktori Pokdakan dan halaman profil publik Anda.
                  Foto baru otomatis dikompresi (maks. 1000px) dan file foto lama otomatis dihapus.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <label
                    htmlFor="prof-foto-upload"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#133A2C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a4e3b]"
                  >
                    {profFotoUploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Camera className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                    )}
                    <span>
                      {profFotoUploading ? 'Mengunggah...' : 'Ganti Foto Lokasi / Kelompok'}
                    </span>
                    <input
                      id="prof-foto-upload"
                      type="file"
                      accept="image/*"
                      disabled={profFotoUploading}
                      onChange={handleProfilePhotoSelect}
                      className="sr-only"
                    />
                  </label>
                </div>
                {profFotoFeedback && (
                  <p className="text-xs font-medium text-[#133A2C]" role="status">
                    {profFotoFeedback}
                  </p>
                )}
              </div>
            </div>
          </div>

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

          {/* Wilayah Dependent Dropdown, Tanggal & Kontak */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="prof-kec" className="block text-xs font-semibold text-slate-700">
                Kecamatan <span className="text-red-600">*</span>
              </label>
              <select
                id="prof-kec"
                value={profKecamatan}
                onChange={(e) => {
                  const nextKec = e.target.value;
                  setProfKecamatan(nextKec);
                  setProfDesa(getDesaByKecamatan(nextKec)[0] ?? '');
                }}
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
              <select
                id="prof-desa"
                required
                value={profDesa}
                onChange={(e) => setProfDesa(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
              >
                <option value="">Pilih Desa / Kelurahan</option>
                {profDesaOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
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

          {/* Sertifikasi, Jenis Wadah & WA */}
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

          {/* Form Pengayaan Kapasitas & Usaha */}
          <div className="border-t border-slate-200 pt-5 space-y-5">
            <div>
              <h3 className="text-sm font-bold text-[#133A2C]">
                Kapasitas Produksi, Segmen Usaha &amp; Fasilitas Layanan
              </h3>
              <p className="text-xs text-slate-500">
                Informasi ini membantu pembeli partai besar, hotel, atau pembudidaya lain menemukan
                spesifikasi unit Anda.
              </p>
            </div>

            {/* Segmen Usaha Utama */}
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">Segmen Usaha Utama</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {SEGMEN_USAHA_OPTIONS.map((seg) => {
                  const checked = profSegmenUsaha.includes(seg);
                  return (
                    <label
                      key={seg}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        checked
                          ? 'border-[#133A2C] bg-[#E8F3E8] text-[#133A2C]'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setProfSegmenUsaha((prev) => toggleArrayValue(prev, seg))}
                        className="h-4 w-4 rounded border-slate-300 text-[#133A2C] focus:ring-[#133A2C]"
                      />
                      <span>{seg}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Komoditas Utama */}
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">Komoditas Utama</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {KOMODITAS_UTAMA_OPTIONS.map((kom) => {
                  const checked = profKomoditasUtama.includes(kom);
                  return (
                    <label
                      key={kom}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        checked
                          ? 'border-[#133A2C] bg-[#E8F3E8] text-[#133A2C]'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setProfKomoditasUtama((prev) => toggleArrayValue(prev, kom))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-[#133A2C] focus:ring-[#133A2C]"
                      />
                      <span>{kom}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Skala & Kapasitas */}
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label
                  htmlFor="prof-wadah"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Jumlah Kolam / Petak KJA
                </label>
                <input
                  id="prof-wadah"
                  type="number"
                  min={0}
                  value={profJumlahWadah}
                  onChange={(e) => setProfJumlahWadah(e.target.value)}
                  placeholder="Contoh: 12"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="prof-luas" className="block text-xs font-semibold text-slate-700">
                  Luas Area Budidaya (m²)
                </label>
                <input
                  id="prof-luas"
                  type="number"
                  min={0}
                  value={profLuasArea}
                  onChange={(e) => setProfLuasArea(e.target.value)}
                  placeholder="Contoh: 1500"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label
                  htmlFor="prof-kapasitas"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Estimasi Kapasitas Produksi
                </label>
                <input
                  id="prof-kapasitas"
                  type="text"
                  value={profKapasitasProduksi}
                  onChange={(e) => setProfKapasitasProduksi(e.target.value)}
                  placeholder="Contoh: 2 Ton / Siklus atau 50.000 Ekor / Bulan"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* Fasilitas Layanan */}
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">Fasilitas Layanan</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {FASILITAS_OPTIONS.map((fas) => {
                  const checked = profFasilitas.includes(fas);
                  return (
                    <label
                      key={fas}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        checked
                          ? 'border-[#133A2C] bg-[#E8F3E8] text-[#133A2C]'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setProfFasilitas((prev) => toggleArrayValue(prev, fas))}
                        className="h-4 w-4 rounded border-slate-300 text-[#133A2C] focus:ring-[#133A2C]"
                      />
                      <span>{fas}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Peta & Koordinat */}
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
              disabled={profBusy}
              className="rounded-xl bg-[#133A2C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b] disabled:opacity-50"
            >
              {profBusy ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
            </button>
          </div>
        </form>
      )}

      {/* Modal Catat Terjual / Panen Sebagian */}
      {sellTargetItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sell-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSellTargetItem(null)}
              aria-label="Tutup modal catat terjual"
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <h2 id="sell-modal-title" className="text-lg font-extrabold text-[#133A2C] pr-8">
              Catat Terjual / Realisasi Panen
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {sellTargetItem.komoditas} ({sellTargetItem.ukuran_ekor_per_kg}) · Stok tercatat:{' '}
              <strong className="font-mono-tabular text-slate-800">
                {formatStockQuantity(
                  sellTargetItem.estimasi_tonase_kg,
                  sellTargetItem.kategori_produk ?? 'Konsumsi'
                )}
              </strong>
            </p>

            <form onSubmit={handleSubmitSellModal} className="mt-4 space-y-4">
              <div
                role="radiogroup"
                aria-label="Mode pencatatan penjualan"
                className="grid grid-cols-1 sm:grid-cols-2 gap-2"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={sellMode === 'habis'}
                  onClick={() => {
                    setSellMode('habis');
                    setSellAmount(String(sellTargetItem.estimasi_tonase_kg));
                    setSellError(null);
                  }}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                    sellMode === 'habis'
                      ? 'border-[#133A2C] bg-[#E8F3E8] text-[#133A2C]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Terjual Habis (Tutup Stok)
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={sellMode === 'sebagian'}
                  onClick={() => {
                    setSellMode('sebagian');
                    const half = Math.max(1, Math.floor(sellTargetItem.estimasi_tonase_kg / 2));
                    setSellAmount(String(half));
                    setSellError(null);
                  }}
                  className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                    sellMode === 'sebagian'
                      ? 'border-[#133A2C] bg-[#E8F3E8] text-[#133A2C]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Panen Sebagian (Kurangi Sisa Stok)
                </button>
              </div>

              {sellError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
                >
                  {sellError}
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sell-amount"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Volume Terjual (
                    {(sellTargetItem.kategori_produk ?? 'Konsumsi') === 'Benih' ? 'Ekor' : 'Kg'})
                  </label>
                  <input
                    id="sell-amount"
                    type="number"
                    required
                    min={1}
                    value={sellAmount}
                    onChange={(e) => setSellAmount(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular"
                  />
                  {sellMode === 'sebagian' && Number(sellAmount) > 0 && (
                    <p className="mt-1 text-[11px] font-medium text-[#133A2C]">
                      Sisa stok di etalase:{' '}
                      <span className="font-mono-tabular font-bold">
                        {formatStockQuantity(
                          Math.max(0, sellTargetItem.estimasi_tonase_kg - Number(sellAmount)),
                          sellTargetItem.kategori_produk ?? 'Konsumsi'
                        )}
                      </span>
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="sell-price" className="block text-xs font-semibold text-slate-700">
                    Harga Jual (Rp / satuan, opsional)
                  </label>
                  <input
                    id="sell-price"
                    type="number"
                    min={0}
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular"
                  />
                </div>

                <div>
                  <label htmlFor="sell-date" className="block text-xs font-semibold text-slate-700">
                    Tanggal Panen
                  </label>
                  <input
                    id="sell-date"
                    type="date"
                    required
                    value={sellDate}
                    onChange={(e) => setSellDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm font-mono-tabular"
                  />
                </div>

                <div>
                  <label htmlFor="sell-buyer" className="block text-xs font-semibold text-slate-700">
                    Pembeli / Tujuan Pasar
                  </label>
                  <input
                    id="sell-buyer"
                    type="text"
                    required
                    value={sellBuyer}
                    onChange={(e) => setSellBuyer(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSellTargetItem(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={sellBusy}
                  className="rounded-xl bg-[#133A2C] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1a4e3b] disabled:opacity-50"
                >
                  {sellBusy
                    ? 'Menyimpan...'
                    : sellMode === 'habis'
                      ? 'Konfirmasi Terjual Habis'
                      : 'Catat Panen Sebagian'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Poster Status WA */}
      <PosterStatusWAModal
        item={posterItem}
        pokdakan={activePokdakan}
        onClose={() => setPosterItem(null)}
      />

      {/* Modal Kartu Profil Digital & QR Code */}
      <KartuQRPokdakan
        pokdakan={activePokdakan}
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
      />
    </div>
  );
}
