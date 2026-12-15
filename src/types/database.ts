export type StatusPanenEnum =
  | 'MASA_PEMELIHARAAN'
  | 'SIAP_PANEN'
  | 'ESTIMASI_PANEN'
  | 'TERJUAL';

export type KomoditasEnum =
  | 'Nila'
  | 'Lele'
  | 'Patin'
  | 'Gurame'
  | 'Ikan Mas'
  | 'Bawal'
  | 'Udang'
  | 'Lainnya';

export type KategoriProdukEnum = 'Konsumsi' | 'Benih';

export type SertifikasiEnum = 'Belum Ada' | 'CPIB' | 'CBIB' | 'CPIB & CBIB';

export type TipePelakuEnum = 'Kelompok' | 'Perorangan';

export interface Pokdakan {
  id: string;
  user_id: string;
  kode_kelompok: string;
  tipe_pelaku?: TipePelakuEnum;
  nama_kelompok: string;
  nama_ketua: string;
  no_wa: string;
  kecamatan: string;
  desa: string;
  alamat_lengkap?: string | null;
  tanggal_terdata?: string | null;
  jenis_kolam: string;
  latitude: number | null;
  longitude: number | null;
  sertifikasi?: SertifikasiEnum;
  nomor_sertifikat?: string | null;
  is_verified: boolean;
  is_admin: boolean;
  created_at: string;
  foto_profil_url?: string | null;
  segmen_usaha?: string[];
  komoditas_utama?: string[];
  jumlah_wadah?: number | null;
  luas_area_m2?: number | null;
  kapasitas_produksi?: string | null;
  fasilitas?: string[];
  jumlah_dilihat?: number;
}

export interface EtalaseProduksi {
  id: string;
  pokdakan_id: string;
  nama_pembudidaya: string;
  kategori_produk: KategoriProdukEnum;
  komoditas: KomoditasEnum;
  komoditas_lainnya: string | null;
  status_panen: StatusPanenEnum;
  estimasi_tonase_kg: number;
  ukuran_ekor_per_kg: string;
  harga_per_kg: number | null;
  tanggal_perkiraan_panen: string;
  foto_url: string | null;
  keterangan: string | null;
  no_wa_kontak?: string | null;
  kecamatan_kolam?: string | null;
  desa_kolam?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  updated_at: string;
}

export interface EtalaseWithPokdakan extends EtalaseProduksi {
  pokdakan: Pokdakan;
}

export interface LogRealisasiPanen {
  id: string;
  pokdakan_id: string;
  nama_pembudidaya: string;
  kategori_produk: KategoriProdukEnum;
  komoditas: KomoditasEnum;
  berat_terjual_kg: number;
  harga_jual_per_kg: number | null;
  tanggal_panen: string;
  pembeli_tujuan: string;
  created_at: string;
}

export interface UserSession {
  userId: string;
  email: string;
  pokdakanId: string | null;
  isAdmin: boolean;
}

export type SortOption = 'terbaru' | 'tonase_terbesar' | 'panen_terdekat';

export interface EtalaseFilter {
  search: string;
  komoditas: KomoditasEnum | 'Semua';
  kategoriProduk: 'Semua' | KategoriProdukEnum;
  hanyaTersertifikasi: boolean;
  kecamatan: string;
  status: 'SEMUA_AKTIF' | 'SIAP_PANEN' | 'ESTIMASI_PANEN' | 'MASA_PEMELIHARAAN';
  sort: SortOption;
}
