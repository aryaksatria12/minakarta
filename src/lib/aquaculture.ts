import type {
  EtalaseFilter,
  EtalaseProduksi,
  EtalaseWithPokdakan,
  KategoriProdukEnum,
  KomoditasEnum,
  LogRealisasiPanen,
  Pokdakan,
} from '../types/database';
import { formatNomorWA } from '../utils/formatters';

export interface BentoMetrics {
  stokSiapPanenKonsumsiKg: number;
  stokSiapPanenKonsumsiTon: number;
  stokSiapPanenBenihEkor: number;
  jumlahPokdakanAktif: number;
  jumlahKecamatanAktif: number;
  totalPanenKonsumsiKg: number;
  totalPanenKonsumsiTon: number;
  totalPanenBenihEkor: number;
  topKomoditas: Array<{ komoditas: KomoditasEnum; totalKg: number }>;
}

/**
 * Checks whether a Pokdakan holds an active CPIB or CBIB certification.
 */
export function hasValidCertification(pokdakan: Pick<Pokdakan, 'sertifikasi'>): boolean {
  return Boolean(pokdakan.sertifikasi && pokdakan.sertifikasi !== 'Belum Ada');
}

/**
 * Normalizes WhatsApp numbers to Indonesian international format (628xxx).
 */
export function normalizeWhatsAppNumber(raw: string): string {
  return formatNomorWA(raw);
}

/**
 * Parses a combined GPS coordinate string like "-6.5569, 107.4434" into numeric lat/lng.
 */
export function parseCoordinatePair(raw: string): { lat: number; lng: number } | null {
  const parts = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length !== 2) return null;
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

/**
 * Formats numeric lat/lng into a clean combined coordinate string.
 */
export function formatCoordinatePair(lat: number | null | undefined, lng: number | null | undefined): string {
  const safeLat = typeof lat === 'number' && Number.isFinite(lat) ? lat : -6.5569;
  const safeLng = typeof lng === 'number' && Number.isFinite(lng) ? lng : 107.4434;
  return `${safeLat.toFixed(4)}, ${safeLng.toFixed(4)}`;
}

/**
 * Resolves effective WhatsApp contact number prioritizing pond-specific no_wa_kontak.
 */
export function getEffectiveEtalaseContact(
  item: Pick<EtalaseProduksi, 'no_wa_kontak'>,
  pokdakan: Pick<Pokdakan, 'no_wa'>
): string {
  const pondWa = item.no_wa_kontak?.trim();
  return normalizeWhatsAppNumber(pondWa ? pondWa : pokdakan.no_wa);
}

/**
 * Resolves effective kecamatan/desa prioritizing pond-specific location overrides.
 */
export function getEffectiveEtalaseLocation(
  item: Pick<EtalaseProduksi, 'kecamatan_kolam' | 'desa_kolam'>,
  pokdakan: Pick<Pokdakan, 'kecamatan' | 'desa'>
): { kecamatan: string; desa: string } {
  const kecamatan = item.kecamatan_kolam?.trim() || pokdakan.kecamatan;
  const desa = item.desa_kolam?.trim() || pokdakan.desa;
  return { kecamatan, desa };
}

/**
 * Builds an encoded WhatsApp direct contact URL with MinaKarta pre-filled message
 * matching product category unit (kg vs ekor).
 */
export function buildWhatsAppUrl(params: {
  noWa: string;
  namaKelompok: string;
  kecamatan: string;
  komoditas: string;
  estimasiJumlah: number;
  kategoriProduk?: KategoriProdukEnum;
}): string {
  const phone = normalizeWhatsAppNumber(params.noWa);
  const category = params.kategoriProduk ?? 'Konsumsi';
  const unitLabel =
    category === 'Benih' ? `benih ikan ${params.komoditas}` : `ikan ${params.komoditas}`;
  const formattedQty = formatStockQuantity(params.estimasiJumlah, category);
  const message = `Halo Pokdakan ${params.namaKelompok} (Kec. ${params.kecamatan}), saya melihat etalase stok ${unitLabel} (${formattedQty}) di MinaKarta. Apakah stok masih tersedia?`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/**
 * Formats integer/decimal weight in Kg cleanly for Indonesian locale.
 */
export function formatWeightKg(kg: number): string {
  if (!Number.isFinite(kg) || kg < 0) return '0 Kg';
  return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(kg)} Kg`;
}

/**
 * Formats seed stock quantity in Ekor cleanly for Indonesian locale.
 */
export function formatCountEkor(ekor: number): string {
  if (!Number.isFinite(ekor) || ekor < 0) return '0 Ekor';
  return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(ekor)} Ekor`;
}

/**
 * Formats stock quantity based on product category (Konsumsi -> Kg, Benih -> Ekor).
 */
export function formatStockQuantity(
  amount: number,
  kategoriProduk: KategoriProdukEnum = 'Konsumsi'
): string {
  return kategoriProduk === 'Benih' ? formatCountEkor(amount) : formatWeightKg(amount);
}

/**
 * Converts Kg to Tons with 1 or 2 decimals for Bento summary cards.
 */
export function formatTonase(kg: number): string {
  if (!Number.isFinite(kg) || kg <= 0) return '0 Ton';
  const ton = kg / 1000;
  return `${new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: ton < 10 ? 1 : 0,
    maximumFractionDigits: 2,
  }).format(ton)} Ton`;
}

/**
 * Formats Indonesian Rupiah per Kg or per Ekor, or returns negotiation fallback.
 */
export function formatHargaPerUnit(
  harga: number | null | undefined,
  kategoriProduk: KategoriProdukEnum = 'Konsumsi'
): string {
  if (harga === null || harga === undefined || !Number.isFinite(harga) || harga <= 0) {
    return 'Nego langsung via WA';
  }
  const unit = kategoriProduk === 'Benih' ? 'ekor' : 'kg';
  return `Rp ${new Intl.NumberFormat('id-ID').format(harga)} / ${unit}`;
}

export function formatHargaPerKg(harga: number | null | undefined): string {
  return formatHargaPerUnit(harga, 'Konsumsi');
}

/**
 * Formats relative time in Indonesian (e.g., "Diperbarui hari ini", "Diperbarui 2 hari lalu").
 */
export function formatRelativeUpdate(isoDate: string, now: Date = new Date()): string {
  const updated = new Date(isoDate);
  if (Number.isNaN(updated.getTime())) return 'Baru diperbarui';
  const diffMs = now.getTime() - updated.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffHours < 1) return 'Diperbarui baru saja';
  if (diffHours < 24) return `Diperbarui ${diffHours} jam lalu`;
  if (diffDays === 1) return 'Diperbarui kemarin';
  if (diffDays < 30) return `Diperbarui ${diffDays} hari lalu`;
  return `Diperbarui ${updated.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

/**
 * Formats Indonesian harvest date (e.g., "18 Des 2026").
 */
export function formatTanggalPanen(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Joins etalase rows with their Pokdakan and filters for active public listings
 * (only verified Pokdakan and status != TERJUAL).
 */
export function getPublicEtalaseListings(
  etalase: EtalaseProduksi[],
  pokdakanList: Pokdakan[],
  filter: EtalaseFilter
): EtalaseWithPokdakan[] {
  const pokdakanMap = new Map(pokdakanList.map((p) => [p.id, p]));
  const query = filter.search.trim().toLowerCase();

  const joined: EtalaseWithPokdakan[] = [];
  for (const item of etalase) {
    if (item.status_panen === 'TERJUAL') continue;
    const pokdakan = pokdakanMap.get(item.pokdakan_id);
    if (!pokdakan || !pokdakan.is_verified) continue;

    const category = item.kategori_produk ?? 'Konsumsi';
    if (filter.kategoriProduk !== 'Semua' && category !== filter.kategoriProduk) {
      continue;
    }

    if (filter.hanyaTersertifikasi && !hasValidCertification(pokdakan)) {
      continue;
    }

    if (filter.komoditas !== 'Semua' && item.komoditas !== filter.komoditas) {
      continue;
    }

    const effectiveLoc = getEffectiveEtalaseLocation(item, pokdakan);
    if (
      filter.kecamatan &&
      filter.kecamatan !== 'Semua' &&
      effectiveLoc.kecamatan !== filter.kecamatan
    ) {
      continue;
    }

    if (filter.status !== 'SEMUA_AKTIF' && item.status_panen !== filter.status) {
      continue;
    }

    if (query) {
      const haystack = [
        item.komoditas,
        item.komoditas_lainnya ?? '',
        category,
        item.nama_pembudidaya,
        pokdakan.nama_kelompok,
        effectiveLoc.desa,
        effectiveLoc.kecamatan,
        pokdakan.sertifikasi ?? '',
        item.keterangan ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) continue;
    }

    joined.push({ ...item, kategori_produk: category, pokdakan });
  }

  joined.sort((a, b) => {
    if (filter.sort === 'tonase_terbesar') {
      return b.estimasi_tonase_kg - a.estimasi_tonase_kg;
    }
    if (filter.sort === 'panen_terdekat') {
      return (
        new Date(a.tanggal_perkiraan_panen).getTime() -
        new Date(b.tanggal_perkiraan_panen).getTime()
      );
    }
    return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
  });

  return joined;
}

/**
 * Computes real-time Bento Grid summary metrics separating Konsumsi (Kg/Ton) from Benih (Ekor).
 */
export function computeBentoMetrics(
  pokdakanList: Pokdakan[],
  etalase: EtalaseProduksi[],
  logs: LogRealisasiPanen[]
): BentoMetrics {
  const verifiedPokdakan = pokdakanList.filter((p) => p.is_verified && !p.is_admin);
  const verifiedIds = new Set(verifiedPokdakan.map((p) => p.id));

  let stokSiapPanenKonsumsiKg = 0;
  let stokSiapPanenBenihEkor = 0;

  for (const item of etalase) {
    if (!verifiedIds.has(item.pokdakan_id) || item.status_panen !== 'SIAP_PANEN') {
      continue;
    }
    const category = item.kategori_produk ?? 'Konsumsi';
    const qty = Number(item.estimasi_tonase_kg || 0);
    if (category === 'Benih') {
      stokSiapPanenBenihEkor += qty;
    } else {
      stokSiapPanenKonsumsiKg += qty;
    }
  }

  const kecamatanSet = new Set(verifiedPokdakan.map((p) => p.kecamatan));

  let totalPanenKonsumsiKg = 0;
  let totalPanenBenihEkor = 0;
  const komoditasTotals = new Map<KomoditasEnum, number>();

  for (const log of logs) {
    const category = log.kategori_produk ?? 'Konsumsi';
    const qty = Number(log.berat_terjual_kg || 0);
    if (category === 'Benih') {
      totalPanenBenihEkor += qty;
    } else {
      totalPanenKonsumsiKg += qty;
      komoditasTotals.set(
        log.komoditas,
        (komoditasTotals.get(log.komoditas) ?? 0) + qty
      );
    }
  }

  const topKomoditas = Array.from(komoditasTotals.entries())
    .map(([komoditas, totalKg]) => ({ komoditas, totalKg }))
    .sort((a, b) => b.totalKg - a.totalKg)
    .slice(0, 3);

  return {
    stokSiapPanenKonsumsiKg,
    stokSiapPanenKonsumsiTon: Number((stokSiapPanenKonsumsiKg / 1000).toFixed(2)),
    stokSiapPanenBenihEkor,
    jumlahPokdakanAktif: verifiedPokdakan.length,
    jumlahKecamatanAktif: kecamatanSet.size,
    totalPanenKonsumsiKg,
    totalPanenKonsumsiTon: Number((totalPanenKonsumsiKg / 1000).toFixed(2)),
    totalPanenBenihEkor,
    topKomoditas,
  };
}

/**
 * Validates required fields when creating/updating a Pokdakan profile.
 */
export function validatePokdakanInput(input: {
  nama_kelompok: string;
  nama_ketua: string;
  no_wa: string;
  kecamatan: string;
  desa: string;
  jenis_kolam: string;
}): string | null {
  if (!input.nama_kelompok.trim()) return 'Nama kelompok/usaha wajib diisi.';
  if (!input.nama_ketua.trim()) return 'Nama ketua/pengelola wajib diisi.';
  const normalizedWa = normalizeWhatsAppNumber(input.no_wa);
  if (normalizedWa.length < 10 || !normalizedWa.startsWith('62')) {
    return 'Nomor WhatsApp harus valid dengan awalan 62 (contoh: 6281234567890).';
  }
  if (!input.kecamatan.trim()) return 'Kecamatan Purwakarta wajib dipilih.';
  if (!input.desa.trim()) return 'Nama desa/kelurahan wajib diisi.';
  if (!input.jenis_kolam.trim()) return 'Jenis kolam/wadah budidaya wajib dipilih.';
  return null;
}

/**
 * Validates required fields when adding/updating an Etalase Produksi stock item.
 */
export function validateEtalaseInput(input: {
  nama_pembudidaya: string;
  kategori_produk: KategoriProdukEnum;
  komoditas: KomoditasEnum;
  komoditas_lainnya?: string | null;
  estimasi_tonase_kg: number;
  ukuran_ekor_per_kg: string;
  tanggal_perkiraan_panen: string;
}): string | null {
  if (!input.nama_pembudidaya.trim()) return 'Nama pembudidaya / pemilik kolam wajib diisi.';
  if (input.komoditas === 'Lainnya' && !input.komoditas_lainnya?.trim()) {
    return 'Sebutkan nama komoditas lainnya.';
  }
  if (!Number.isFinite(input.estimasi_tonase_kg) || input.estimasi_tonase_kg <= 0) {
    return input.kategori_produk === 'Benih'
      ? 'Estimasi jumlah stok benih harus lebih dari 0 Ekor.'
      : 'Estimasi berat panen harus lebih dari 0 Kg.';
  }
  if (!input.ukuran_ekor_per_kg.trim()) {
    return input.kategori_produk === 'Benih'
      ? 'Ukuran benih (cm) wajib diisi.'
      : 'Ukuran ikan (ekor/kg) wajib diisi.';
  }
  if (!input.tanggal_perkiraan_panen.trim()) {
    return 'Tanggal perkiraan panen wajib diisi.';
  }
  return null;
}
