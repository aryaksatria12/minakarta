import { WILAYAH_PURWAKARTA } from '../constants/wilayah';
import type { KomoditasEnum, SertifikasiEnum, StatusPanenEnum } from '../types/database';

export const KECAMATAN_PURWAKARTA: readonly string[] = Object.keys(WILAYAH_PURWAKARTA);

export const JENIS_KOLAM_OPTIONS: readonly string[] = [
  'KJA Jatiluhur',
  'KJA Cirata',
  'Kolam Tanah',
  'Kolam Terpal',
  'Kolam Beton',
  'Bioflok',
  'Lainnya',
] as const;

export const KOMODITAS_LIST: readonly KomoditasEnum[] = [
  'Nila',
  'Lele',
  'Patin',
  'Gurame',
  'Ikan Mas',
  'Bawal',
  'Udang',
  'Lainnya',
] as const;

export const SEGMEN_USAHA_OPTIONS: readonly string[] = [
  'Pembenihan',
  'Pendederan',
  'Pembesaran',
  'Pengolahan',
] as const;

export const KOMODITAS_UTAMA_OPTIONS: readonly string[] = [
  'Nila',
  'Lele',
  'Patin',
  'Gurame',
  'Ikan Mas',
  'Bawal',
  'Udang',
] as const;

export const FASILITAS_OPTIONS: readonly string[] = [
  'Packing Oksigen',
  'Layanan Antar Lokal',
  'Siap Partai Besar',
  'Bisa Survei Kolam',
] as const;

export const CATEGORY_PILLS: ReadonlyArray<KomoditasEnum | 'Semua'> = [
  'Semua',
  'Nila',
  'Lele',
  'Patin',
  'Gurame',
  'Ikan Mas',
  'Bawal',
  'Udang',
  'Lainnya',
];

export const SERTIFIKASI_OPTIONS: ReadonlyArray<{
  value: SertifikasiEnum;
  label: string;
}> = [
  { value: 'Belum Ada', label: 'Belum Tersertifikasi / Dalam Proses' },
  { value: 'CPIB', label: 'CPIB (Cara Pembenihan Ikan yang Baik)' },
  { value: 'CBIB', label: 'CBIB (Cara Budidaya Ikan yang Baik)' },
  { value: 'CPIB & CBIB', label: 'Tersertifikasi CPIB & CBIB' },
];

export const STATUS_LABELS: Record<StatusPanenEnum, string> = {
  SIAP_PANEN: 'Siap Panen',
  ESTIMASI_PANEN: 'Estimasi Panen',
  MASA_PEMELIHARAAN: 'Masa Pemeliharaan',
  TERJUAL: 'Terjual',
};

export const PURWAKARTA_CENTER: [number, number] = [-6.5569, 107.4434];

export const GENERATED_IMAGES = {
  heroJatiluhur: '/src/assets/images/hero_jatiluhur_kja_1797248075301.jpg',
  bentoKolam: '/src/assets/images/bento_kolam_kja_1797248076844.jpg',
  bentoPanen: '/src/assets/images/bento_panen_ikan_1797248074895.jpg',
  ikanNila: '/src/assets/images/produk_ikan_nila_1797248077283.jpg',
  ikanLelePatin: '/src/assets/images/produk_ikan_lele_patin_1797248078095.jpg',
  ikanGurameMas: '/src/assets/images/produk_ikan_gurame_mas_1797248076807.jpg',
} as const;
