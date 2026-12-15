import Papa from 'papaparse';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';
import type {
  EtalaseProduksi,
  KomoditasEnum,
  LogRealisasiPanen,
  Pokdakan,
  SertifikasiEnum,
  StatusPanenEnum,
  TipePelakuEnum,
  UserSession,
} from '../types/database';
import { normalizeWhatsAppNumber } from './aquaculture';
import {
  extractFotoIkanStoragePath,
  resolveLoginEmailFromInput,
} from '../utils/formatters';

function requireSupabase() {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    throw new Error(
      'Konfigurasi Supabase (VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY) belum tersedia.'
    );
  }
  return supabase;
}

export async function fetchAllMarketplaceData(): Promise<{
  pokdakan: Pokdakan[];
  etalase: EtalaseProduksi[];
  logs: LogRealisasiPanen[];
}> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    return {
      pokdakan: [],
      etalase: [],
      logs: [],
    };
  }

  const [pkRes, etRes, logRes] = await Promise.all([
    supabase.from('pokdakan').select('*').order('created_at', { ascending: false }),
    supabase.from('etalase_produksi').select('*').order('updated_at', { ascending: false }),
    supabase.from('log_realisasi_panen').select('*').order('tanggal_panen', { ascending: false }),
  ]);

  const firstError = pkRes.error || etRes.error || logRes.error;
  if (firstError) {
    throw new Error(`Gagal memuat data dari Supabase: ${firstError.message}`);
  }

  return {
    pokdakan: (pkRes.data ?? []) as Pokdakan[],
    etalase: (etRes.data ?? []) as EtalaseProduksi[],
    logs: (logRes.data ?? []) as LogRealisasiPanen[],
  };
}

export async function restoreCurrentSession(): Promise<{
  session: UserSession | null;
  pokdakan: Pokdakan | null;
}> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) {
    return { session: null, pokdakan: null };
  }

  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.user) {
    return { session: null, pokdakan: null };
  }

  const user = data.session.user;
  const { data: pk } = await supabase
    .from('pokdakan')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  const pokdakan = (pk as Pokdakan | null) ?? null;
  return {
    session: {
      userId: user.id,
      email: user.email ?? '',
      pokdakanId: pokdakan?.id ?? null,
      isAdmin: pokdakan?.is_admin ?? false,
    },
    pokdakan,
  };
}

export async function signInWithEmail(
  identifier: string,
  password: string
): Promise<{ session: UserSession; pokdakan: Pokdakan | null }> {
  const resolvedEmail = resolveLoginEmailFromInput(identifier);
  if (!resolvedEmail || !resolvedEmail.includes('@')) {
    throw new Error(
      'Masukkan Nomor WhatsApp aktif yang valid (contoh: 08123456789) atau email akun.'
    );
  }
  if (!password || password.length < 6) {
    throw new Error('PIN / Kata sandi minimal 6 karakter.');
  }

  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: resolvedEmail,
    password,
  });
  if (error || !data.user) {
    throw new Error(error?.message || 'Nomor WhatsApp / email atau PIN tidak sesuai.');
  }

  const { data: pk, error: pkError } = await supabase
    .from('pokdakan')
    .select('*')
    .eq('user_id', data.user.id)
    .maybeSingle();

  if (pkError) {
    throw new Error(`Gagal memuat profil kelompok: ${pkError.message}`);
  }

  const pokdakan = (pk as Pokdakan | null) ?? null;
  return {
    session: {
      userId: data.user.id,
      email: data.user.email ?? resolvedEmail,
      pokdakanId: pokdakan?.id ?? null,
      isAdmin: pokdakan?.is_admin ?? false,
    },
    pokdakan,
  };
}

export async function requestPasswordReset(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Masukkan alamat email terdaftar yang valid.');
  }

  const supabase = requireSupabase();
  const redirectTo =
    typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
    redirectTo,
  });

  if (error) {
    throw new Error(error.message || 'Gagal mengirim tautan reset kata sandi.');
  }
}

export async function signOutAccount(): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase && isSupabaseConfigured) {
    await supabase.auth.signOut();
  }
}

export async function registerPokdakanAccount(params: {
  email?: string;
  password: string;
  tipe_pelaku?: TipePelakuEnum;
  nama_kelompok: string;
  nama_ketua: string;
  no_wa: string;
  kecamatan: string;
  desa: string;
  alamat_lengkap?: string | null;
  tanggal_terdata?: string | null;
  jenis_kolam?: string;
  sertifikasi?: SertifikasiEnum;
  nomor_sertifikat?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}): Promise<{ session: UserSession; pokdakan: Pokdakan }> {
  const normalizedWa = normalizeWhatsAppNumber(params.no_wa);
  if (normalizedWa.length < 10 || !normalizedWa.startsWith('62')) {
    throw new Error('Masukkan Nomor WhatsApp aktif yang valid (contoh: 08123456789).');
  }

  const cleanEmail = params.email?.trim()
    ? resolveLoginEmailFromInput(params.email)
    : `${normalizedWa}@minakarta.id`;

  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Nomor WhatsApp atau email login tidak valid.');
  }
  if (!params.password || params.password.length < 6) {
    throw new Error('PIN / Kata sandi minimal 6 karakter.');
  }

  const kode = `MK-${params.kecamatan.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 899)}`;
  const tipePelaku: TipePelakuEnum = params.tipe_pelaku ?? 'Kelompok';
  const sertifikasi: SertifikasiEnum = params.sertifikasi ?? 'Belum Ada';
  const nomorSertifikat =
    sertifikasi !== 'Belum Ada' && params.nomor_sertifikat?.trim()
      ? params.nomor_sertifikat.trim()
      : null;
  const alamatLengkap = params.alamat_lengkap?.trim() || null;
  const tanggalTerdata = params.tanggal_terdata || new Date().toISOString().slice(0, 10);
  const jenisKolam = params.jenis_kolam?.trim() || 'Kolam Tanah';

  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: params.password,
  });
  if (error || !data.user) {
    throw new Error(error?.message || 'Gagal mendaftar di Supabase.');
  }

  const newRow = {
    user_id: data.user.id,
    kode_kelompok: kode,
    tipe_pelaku: tipePelaku,
    nama_kelompok: params.nama_kelompok.trim(),
    nama_ketua: params.nama_ketua.trim(),
    no_wa: normalizedWa,
    kecamatan: params.kecamatan,
    desa: params.desa.trim(),
    alamat_lengkap: alamatLengkap,
    tanggal_terdata: tanggalTerdata,
    jenis_kolam: jenisKolam,
    sertifikasi,
    nomor_sertifikat: nomorSertifikat,
    latitude: params.latitude ?? -6.5569,
    longitude: params.longitude ?? 107.4434,
    is_verified: false,
    is_admin: false,
  };

  const { data: inserted, error: insertError } = await supabase
    .from('pokdakan')
    .insert(newRow)
    .select()
    .single();

  if (insertError || !inserted) {
    throw new Error(insertError?.message || 'Gagal menyimpan profil Pokdakan.');
  }

  const pk = inserted as Pokdakan;
  return {
    session: {
      userId: data.user.id,
      email: cleanEmail,
      pokdakanId: pk.id,
      isAdmin: false,
    },
    pokdakan: pk,
  };
}

export async function uploadFishPhoto(
  pokdakanId: string,
  compressed: { blob: Blob; dataUrl: string }
): Promise<string> {
  const supabase = requireSupabase();
  const fileName = `${pokdakanId}/${Date.now()}.jpg`;
  const { error } = await supabase.storage
    .from('foto-ikan')
    .upload(fileName, compressed.blob, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (error) {
    throw new Error(`Gagal mengunggah foto ke Storage: ${error.message}`);
  }

  const { data } = supabase.storage.from('foto-ikan').getPublicUrl(fileName);
  if (!data?.publicUrl) {
    throw new Error('Gagal mendapatkan URL publik foto dari Storage.');
  }
  return data.publicUrl;
}

/**
 * Uploads a Pokdakan location/identity photo to `foto-ikan/profil/<id>-<ts>.jpg`
 * and deletes the previous `foto-ikan` file if one exists.
 */
export async function uploadPokdakanProfilePhoto(
  pokdakanId: string,
  compressed: { blob: Blob; dataUrl: string },
  previousFotoUrl?: string | null
): Promise<string> {
  const supabase = requireSupabase();
  const fileName = `profil/${pokdakanId}-${Date.now()}.jpg`;

  const { error } = await supabase.storage
    .from('foto-ikan')
    .upload(fileName, compressed.blob, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (error) {
    throw new Error(`Gagal mengunggah foto profil kelompok: ${error.message}`);
  }

  const oldFilePath = extractFotoIkanStoragePath(previousFotoUrl);
  if (oldFilePath && oldFilePath !== fileName) {
    try {
      await supabase.storage.from('foto-ikan').remove([oldFilePath]);
    } catch {
      // Ignore cleanup failures for missing or legacy external objects
    }
  }

  const { data } = supabase.storage.from('foto-ikan').getPublicUrl(fileName);
  if (!data?.publicUrl) {
    throw new Error('Gagal mendapatkan URL publik foto profil.');
  }
  return data.publicUrl;
}

export async function createEtalaseItem(
  payload: Omit<EtalaseProduksi, 'id' | 'updated_at'>
): Promise<EtalaseProduksi> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('etalase_produksi')
    .insert({ ...payload, updated_at: new Date().toISOString() })
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Gagal menyimpan stok etalase.');
  }
  return data as EtalaseProduksi;
}

export async function updateEtalaseStatusOrItem(
  id: string,
  patch: Partial<Omit<EtalaseProduksi, 'id' | 'pokdakan_id'>>
): Promise<EtalaseProduksi> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('etalase_produksi')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Gagal memperbarui stok etalase.');
  }
  return data as EtalaseProduksi;
}

export async function deleteEtalaseItem(id: string): Promise<void> {
  const supabase = requireSupabase();
  const { error } = await supabase.from('etalase_produksi').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function createHarvestLog(
  payload: Omit<LogRealisasiPanen, 'id' | 'created_at'>
): Promise<LogRealisasiPanen> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('log_realisasi_panen')
    .insert(payload)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Gagal mencatat realisasi panen.');
  }
  return data as LogRealisasiPanen;
}

export async function togglePokdakanVerification(
  pokdakanId: string,
  nextVerified: boolean
): Promise<Pokdakan> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('pokdakan')
    .update({ is_verified: nextVerified })
    .eq('id', pokdakanId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Gagal memperbarui status verifikasi Pokdakan.');
  }
  return data as Pokdakan;
}

export type PokdakanProfilePatch = Partial<
  Pick<
    Pokdakan,
    | 'tipe_pelaku'
    | 'nama_kelompok'
    | 'nama_ketua'
    | 'no_wa'
    | 'kecamatan'
    | 'desa'
    | 'alamat_lengkap'
    | 'tanggal_terdata'
    | 'jenis_kolam'
    | 'sertifikasi'
    | 'nomor_sertifikat'
    | 'latitude'
    | 'longitude'
    | 'foto_profil_url'
    | 'segmen_usaha'
    | 'komoditas_utama'
    | 'jumlah_wadah'
    | 'luas_area_m2'
    | 'kapasitas_produksi'
    | 'fasilitas'
  >
>;

export async function updatePokdakanProfile(
  pokdakanId: string,
  patch: PokdakanProfilePatch
): Promise<Pokdakan> {
  const cleanPatch: PokdakanProfilePatch = {
    ...patch,
    ...(patch.no_wa ? { no_wa: normalizeWhatsAppNumber(patch.no_wa) } : {}),
  };

  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from('pokdakan')
    .update(cleanPatch)
    .eq('id', pokdakanId)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Gagal memperbarui profil Pokdakan.');
  }
  return data as Pokdakan;
}

/**
 * Increments jumlah_dilihat safely without throwing if anonymous RLS blocks public updates.
 */
export async function incrementPokdakanViewCount(
  pokdakanId: string,
  nextCount: number
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase || !isSupabaseConfigured) return;

  try {
    await supabase
      .from('pokdakan')
      .update({ jumlah_dilihat: nextCount })
      .eq('id', pokdakanId);
  } catch {
    // Ignore anonymous RLS or missing column errors silently
  }
}

export function exportHarvestLogsCsv(
  logs: LogRealisasiPanen[],
  pokdakanMap: Map<string, Pokdakan>,
  filename = 'catatan-realisasi-panen-minakarta.csv'
): void {
  const rows = logs.map((log) => {
    const pk = pokdakanMap.get(log.pokdakan_id);
    const category = log.kategori_produk ?? 'Konsumsi';
    const unit = category === 'Benih' ? 'Ekor' : 'Kg';
    return {
      Tanggal_Panen: log.tanggal_panen,
      Kelompok_Pokdakan: pk?.nama_kelompok ?? '-',
      Sertifikasi_Pokdakan: pk?.sertifikasi ?? 'Belum Ada',
      Kecamatan: pk?.kecamatan ?? '-',
      Pembudidaya: log.nama_pembudidaya,
      Kategori_Produk: category,
      Komoditas: log.komoditas,
      Jumlah_Terjual: log.berat_terjual_kg,
      Satuan: unit,
      Harga_Jual_Per_Satuan: log.harga_jual_per_kg ?? '',
      Pembeli_Tujuan: log.pembeli_tujuan,
    };
  });

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFilteredPokdakanCsv(
  rows: Array<Record<string, string | number>>,
  filename: string
): void {
  if (rows.length === 0) return;
  const csv = Papa.unparse(rows);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const STATUS_OPTIONS_FOR_FORM: Array<{ value: StatusPanenEnum; label: string }> = [
  { value: 'SIAP_PANEN', label: 'Siap Panen' },
  { value: 'ESTIMASI_PANEN', label: 'Estimasi Panen' },
  { value: 'MASA_PEMELIHARAAN', label: 'Masa Pemeliharaan' },
];

export const DEFAULT_KOMODITAS: KomoditasEnum = 'Nila';
