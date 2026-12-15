import type { Pokdakan } from '../types/database';
import {
  calculateProfileCompleteness,
  hasValidCertification,
  normalizeWhatsAppNumber,
  parseFiniteCoordinate,
} from './aquaculture';

export type AdminPokdakanColumnKey =
  | 'identitas'
  | 'kontak_wa'
  | 'wilayah'
  | 'titik_gps'
  | 'segmen_komoditas'
  | 'skala_kapasitas'
  | 'sertifikasi'
  | 'kelengkapan_status';

export interface AdminPokdakanColumnDef {
  key: AdminPokdakanColumnKey;
  label: string;
  defaultVisible: boolean;
}

export const ADMIN_POKDADAN_COLUMNS: ReadonlyArray<AdminPokdakanColumnDef> = [
  { key: 'identitas', label: 'Identitas Kelompok', defaultVisible: true },
  { key: 'kontak_wa', label: 'Kontak WA', defaultVisible: true },
  { key: 'wilayah', label: 'Wilayah', defaultVisible: true },
  { key: 'titik_gps', label: 'Titik GPS', defaultVisible: false },
  { key: 'segmen_komoditas', label: 'Segmen & Komoditas', defaultVisible: true },
  { key: 'skala_kapasitas', label: 'Skala & Kapasitas', defaultVisible: true },
  { key: 'sertifikasi', label: 'Sertifikasi', defaultVisible: true },
  { key: 'kelengkapan_status', label: 'Kelengkapan & Status', defaultVisible: true },
];

export const DEFAULT_VISIBLE_ADMIN_COLUMNS: Record<AdminPokdakanColumnKey, boolean> = {
  identitas: true,
  kontak_wa: true,
  wilayah: true,
  titik_gps: false,
  segmen_komoditas: true,
  skala_kapasitas: true,
  sertifikasi: true,
  kelengkapan_status: true,
};

export interface AdminPokdakanFilter {
  search: string;
  kecamatan: string;
  segmenUsaha: string;
  sertifikasi: 'Semua' | 'Tersertifikasi' | 'Belum Ada';
  statusAkun: 'Semua' | 'Terverifikasi' | 'Menunggu Verifikasi';
}

export function filterAdminPokdakanList(
  pokdakanList: Pokdakan[],
  filter: AdminPokdakanFilter
): Pokdakan[] {
  const q = filter.search.trim().toLowerCase();

  return pokdakanList.filter((pk) => {
    if (pk.is_admin) return false;

    if (filter.kecamatan !== 'Semua' && pk.kecamatan !== filter.kecamatan) {
      return false;
    }

    if (filter.segmenUsaha !== 'Semua') {
      if (!Array.isArray(pk.segmen_usaha) || !pk.segmen_usaha.includes(filter.segmenUsaha)) {
        return false;
      }
    }

    if (filter.sertifikasi === 'Tersertifikasi' && !hasValidCertification(pk)) {
      return false;
    }
    if (filter.sertifikasi === 'Belum Ada' && hasValidCertification(pk)) {
      return false;
    }

    if (filter.statusAkun === 'Terverifikasi' && !pk.is_verified) {
      return false;
    }
    if (filter.statusAkun === 'Menunggu Verifikasi' && pk.is_verified) {
      return false;
    }

    if (q) {
      const normalizedWa = normalizeWhatsAppNumber(pk.no_wa);
      const haystack = [
        pk.nama_kelompok,
        pk.nama_ketua,
        pk.no_wa,
        normalizedWa,
        pk.kode_kelompok,
        pk.kecamatan,
        pk.desa,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

/**
 * Neutralizes spreadsheet formula injection on user-supplied text cells during CSV export.
 */
export function sanitizeCsvTextCell(value: string | null | undefined): string {
  const str = String(value ?? '').trim();
  if (!str) return '';
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * Builds CSV export rows including ONLY the currently filtered Pokdakan rows
 * and ONLY the columns currently checked by the admin.
 */
export function buildFilteredPokdakanCsvRows(
  filteredRows: Pokdakan[],
  visibleColumns: Record<AdminPokdakanColumnKey, boolean>
): Array<Record<string, string | number>> {
  return filteredRows.map((pk) => {
    const row: Record<string, string | number> = {};

    if (visibleColumns.identitas) {
      row['Kode'] = sanitizeCsvTextCell(pk.kode_kelompok);
      row['Nama Kelompok / Usaha'] = sanitizeCsvTextCell(pk.nama_kelompok);
      row['Tipe Pelaku'] = sanitizeCsvTextCell(pk.tipe_pelaku ?? 'Kelompok');
      row['Nama Ketua / Pengelola'] = sanitizeCsvTextCell(pk.nama_ketua);
    }

    if (visibleColumns.kontak_wa) {
      row['Nomor WhatsApp'] = normalizeWhatsAppNumber(pk.no_wa);
    }

    if (visibleColumns.wilayah) {
      row['Kecamatan'] = sanitizeCsvTextCell(pk.kecamatan);
      row['Desa / Kelurahan'] = sanitizeCsvTextCell(pk.desa);
      row['Alamat Lengkap'] = sanitizeCsvTextCell(pk.alamat_lengkap ?? '');
    }

    if (visibleColumns.titik_gps) {
      const lat = parseFiniteCoordinate(pk.latitude);
      const lng = parseFiniteCoordinate(pk.longitude);
      row['Latitude'] = lat ?? '';
      row['Longitude'] = lng ?? '';
    }

    if (visibleColumns.segmen_komoditas) {
      row['Segmen Usaha'] = sanitizeCsvTextCell((pk.segmen_usaha ?? []).join(', '));
      row['Komoditas Utama'] = sanitizeCsvTextCell((pk.komoditas_utama ?? []).join(', '));
    }

    if (visibleColumns.skala_kapasitas) {
      row['Jenis Wadah'] = sanitizeCsvTextCell(pk.jenis_kolam);
      row['Jumlah Wadah'] = pk.jumlah_wadah ?? '';
      row['Luas Area (m2)'] = pk.luas_area_m2 ?? '';
      row['Kapasitas Produksi'] = sanitizeCsvTextCell(pk.kapasitas_produksi ?? '');
    }

    if (visibleColumns.sertifikasi) {
      row['Sertifikasi'] = sanitizeCsvTextCell(pk.sertifikasi ?? 'Belum Ada');
      row['Nomor Sertifikat'] = sanitizeCsvTextCell(pk.nomor_sertifikat ?? '');
    }

    if (visibleColumns.kelengkapan_status) {
      const completeness = calculateProfileCompleteness(pk);
      row['Kelengkapan Profil (%)'] = completeness.percentage;
      row['Status Akun'] = pk.is_verified ? 'Terverifikasi' : 'Menunggu Verifikasi';
    }

    return row;
  });
}

export function formatAdminCsvFilename(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `database-pembudidaya-purwakarta-${year}-${month}-${day}.csv`;
}
