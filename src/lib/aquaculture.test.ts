import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppUrl,
  computeBentoMetrics,
  formatCoordinatePair,
  formatHargaPerUnit,
  formatStockQuantity,
  formatTonase,
  getEffectiveEtalaseContact,
  getEffectiveEtalaseLocation,
  getPublicEtalaseListings,
  hasValidCertification,
  normalizeWhatsAppNumber,
  parseCoordinatePair,
  validateEtalaseInput,
  validatePokdakanInput,
} from './aquaculture';
import type { EtalaseProduksi, LogRealisasiPanen, Pokdakan } from '../types/database';

const samplePokdakan: Pokdakan[] = [
  {
    id: 'p1',
    user_id: 'u1',
    kode_kelompok: 'PKD-JTL-01',
    tipe_pelaku: 'Kelompok',
    nama_kelompok: 'Pokdakan Tirta Jatiluhur',
    nama_ketua: 'H. Dedi Suryana',
    no_wa: '081234567890',
    kecamatan: 'Jatiluhur',
    desa: 'Jatimekar',
    alamat_lengkap: 'Dermaga Timur Zona 2',
    tanggal_terdata: '2026-10-01',
    jenis_kolam: 'KJA Jatiluhur',
    latitude: -6.528,
    longitude: 107.388,
    sertifikasi: 'CBIB',
    nomor_sertifikat: 'CBIB-001',
    is_verified: true,
    is_admin: false,
    created_at: '2026-10-01T00:00:00Z',
  },
  {
    id: 'p2',
    user_id: 'u2',
    kode_kelompok: 'PKD-PLR-02',
    tipe_pelaku: 'Perorangan',
    nama_kelompok: 'Citra Terpal Plered',
    nama_ketua: 'Dadang',
    no_wa: '6285611122233',
    kecamatan: 'Plered',
    desa: 'Anjun',
    jenis_kolam: 'Kolam Terpal',
    latitude: -6.645,
    longitude: 107.392,
    sertifikasi: 'Belum Ada',
    nomor_sertifikat: null,
    is_verified: true,
    is_admin: false,
    created_at: '2026-10-02T00:00:00Z',
  },
  {
    id: 'p3',
    user_id: 'u3',
    kode_kelompok: 'PKD-WNY-03',
    kode_kelompok_unused: undefined as never,
    nama_kelompok: 'Mina Pending',
    nama_ketua: 'Kang Asep',
    no_wa: '6285611122244',
    kecamatan: 'Wanayasa',
    desa: 'Sukadami',
    jenis_kolam: 'Kolam Tanah',
    latitude: -6.689,
    longitude: 107.562,
    sertifikasi: 'CPIB',
    nomor_sertifikat: null,
    is_verified: false,
    is_admin: false,
    created_at: '2026-10-03T00:00:00Z',
  } as Pokdakan,
];

const sampleEtalase: EtalaseProduksi[] = [
  {
    id: 'e1',
    pokdakan_id: 'p1',
    nama_pembudidaya: 'Asep Saepudin',
    kategori_produk: 'Konsumsi',
    komoditas: 'Nila',
    komoditas_lainnya: null,
    status_panen: 'SIAP_PANEN',
    estimasi_tonase_kg: 1800,
    ukuran_ekor_per_kg: '4-5 ekor/kg',
    harga_per_kg: 28000,
    tanggal_perkiraan_panen: '2026-12-16',
    foto_url: null,
    keterangan: 'Nila merah sehat air deras Jatiluhur',
    no_wa_kontak: '081987654321',
    kecamatan_kolam: 'Babakancikao',
    desa_kolam: 'Cicadas',
    latitude: -6.512,
    longitude: 107.419,
    updated_at: '2026-12-14T02:00:00Z',
  },
  {
    id: 'e2',
    pokdakan_id: 'p2',
    nama_pembudidaya: 'Dadang',
    kategori_produk: 'Benih',
    komoditas: 'Nila',
    komoditas_lainnya: null,
    status_panen: 'SIAP_PANEN',
    estimasi_tonase_kg: 15000,
    ukuran_ekor_per_kg: '5-7 cm',
    harga_per_kg: 150,
    tanggal_perkiraan_panen: '2026-12-15',
    foto_url: null,
    keterangan: 'Benih Nila sehat',
    updated_at: '2026-12-13T00:00:00Z',
  },
  {
    id: 'e3',
    pokdakan_id: 'p3',
    nama_pembudidaya: 'Kang Asep',
    kategori_produk: 'Konsumsi',
    komoditas: 'Gurame',
    komoditas_lainnya: null,
    status_panen: 'SIAP_PANEN',
    estimasi_tonase_kg: 500,
    ukuran_ekor_per_kg: '2 ekor/kg',
    harga_per_kg: 48000,
    tanggal_perkiraan_panen: '2026-12-20',
    foto_url: null,
    keterangan: 'Belum verifikasi admin',
    updated_at: '2026-12-14T01:00:00Z',
  },
];

const sampleLogs: LogRealisasiPanen[] = [
  {
    id: 'l1',
    pokdakan_id: 'p1',
    nama_pembudidaya: 'Asep Saepudin',
    kategori_produk: 'Konsumsi',
    komoditas: 'Nila',
    berat_terjual_kg: 2400,
    harga_jual_per_kg: 27500,
    tanggal_panen: '2026-12-01',
    pembeli_tujuan: 'Pasar Induk Caringin Bandung',
    created_at: '2026-12-01T10:00:00Z',
  },
  {
    id: 'l2',
    pokdakan_id: 'p2',
    nama_pembudidaya: 'Dadang',
    kategori_produk: 'Benih',
    komoditas: 'Nila',
    berat_terjual_kg: 12000,
    harga_jual_per_kg: 150,
    tanggal_panen: '2026-12-05',
    pembeli_tujuan: 'Pembudidaya Sukasari',
    created_at: '2026-12-05T10:00:00Z',
  },
];

test('normalizeWhatsAppNumber converts 08xxx and 8xxx to 628xxx', () => {
  assert.equal(normalizeWhatsAppNumber('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeWhatsAppNumber('6281234567890'), '6281234567890');
});

test('parseCoordinatePair and formatCoordinatePair validate and format GPS inputs', () => {
  assert.deepEqual(parseCoordinatePair('-6.5569, 107.4434'), { lat: -6.5569, lng: 107.4434 });
  assert.equal(parseCoordinatePair('invalid'), null);
  assert.equal(parseCoordinatePair('95, 107'), null);
  assert.equal(formatCoordinatePair(-6.5569, 107.4434), '-6.5569, 107.4434');
});

test('getEffectiveEtalaseContact and Location prioritize pond-specific overrides', () => {
  assert.equal(getEffectiveEtalaseContact(sampleEtalase[0], samplePokdakan[0]), '6281987654321');
  assert.equal(getEffectiveEtalaseContact(sampleEtalase[1], samplePokdakan[1]), '6285611122233');
  assert.deepEqual(getEffectiveEtalaseLocation(sampleEtalase[0], samplePokdakan[0]), {
    kecamatan: 'Babakancikao',
    desa: 'Cicadas',
  });
  assert.deepEqual(getEffectiveEtalaseLocation(sampleEtalase[1], samplePokdakan[1]), {
    kecamatan: 'Plered',
    desa: 'Anjun',
  });
});

test('buildWhatsAppUrl uses kg for Konsumsi and ekor for Benih', () => {
  const urlKonsumsi = buildWhatsAppUrl({
    noWa: '081234567890',
    namaKelompok: 'Tirta Jatiluhur',
    kecamatan: 'Jatiluhur',
    komoditas: 'Nila',
    estimasiJumlah: 1800,
    kategoriProduk: 'Konsumsi',
  });
  assert.ok(decodeURIComponent(urlKonsumsi).includes('ikan Nila (1.800 Kg)'));

  const urlBenih = buildWhatsAppUrl({
    noWa: '081234567890',
    namaKelompok: 'Citra Terpal Plered',
    kecamatan: 'Plered',
    komoditas: 'Nila',
    estimasiJumlah: 15000,
    kategoriProduk: 'Benih',
  });
  assert.ok(decodeURIComponent(urlBenih).includes('benih ikan Nila (15.000 Ekor)'));
});

test('getPublicEtalaseListings filters by kategoriProduk, hanyaTersertifikasi, and pond kecamatan', () => {
  const byPondKec = getPublicEtalaseListings(sampleEtalase, samplePokdakan, {
    search: '',
    komoditas: 'Semua',
    kategoriProduk: 'Semua',
    hanyaTersertifikasi: false,
    kecamatan: 'Babakancikao',
    status: 'SEMUA_AKTIF',
    sort: 'terbaru',
  });
  assert.equal(byPondKec.length, 1);
  assert.equal(byPondKec[0].id, 'e1');

  const benihOnly = getPublicEtalaseListings(sampleEtalase, samplePokdakan, {
    search: '',
    komoditas: 'Semua',
    kategoriProduk: 'Benih',
    hanyaTersertifikasi: false,
    kecamatan: 'Semua',
    status: 'SEMUA_AKTIF',
    sort: 'terbaru',
  });
  assert.equal(benihOnly.length, 1);
  assert.equal(benihOnly[0].id, 'e2');

  const certifiedOnly = getPublicEtalaseListings(sampleEtalase, samplePokdakan, {
    search: '',
    komoditas: 'Semua',
    kategoriProduk: 'Semua',
    hanyaTersertifikasi: true,
    kecamatan: 'Semua',
    status: 'SEMUA_AKTIF',
    sort: 'terbaru',
  });
  assert.equal(certifiedOnly.length, 1);
  assert.equal(certifiedOnly[0].id, 'e1');
});

test('computeBentoMetrics separates Konsumsi Kg/Ton from Benih Ekor', () => {
  const metrics = computeBentoMetrics(samplePokdakan, sampleEtalase, sampleLogs);
  assert.equal(metrics.stokSiapPanenKonsumsiKg, 1800);
  assert.equal(metrics.stokSiapPanenKonsumsiTon, 1.8);
  assert.equal(metrics.stokSiapPanenBenihEkor, 15000);
  assert.equal(metrics.totalPanenKonsumsiKg, 2400);
  assert.equal(metrics.totalPanenBenihEkor, 12000);
  assert.equal(metrics.jumlahPokdakanAktif, 2);
});

test('formatters and certification helper handle Konsumsi and Benih units', () => {
  assert.equal(formatTonase(1800), '1,8 Ton');
  assert.equal(formatStockQuantity(800, 'Konsumsi'), '800 Kg');
  assert.equal(formatStockQuantity(15000, 'Benih'), '15.000 Ekor');
  assert.equal(formatHargaPerUnit(28000, 'Konsumsi'), 'Rp 28.000 / kg');
  assert.equal(formatHargaPerUnit(150, 'Benih'), 'Rp 150 / ekor');
  assert.equal(hasValidCertification(samplePokdakan[0]), true);
  assert.equal(hasValidCertification(samplePokdakan[1]), false);
});

test('validators check Konsumsi and Benih required fields', () => {
  assert.ok(
    validatePokdakanInput({
      nama_kelompok: '',
      nama_ketua: 'Budi',
      no_wa: '628123456789',
      kecamatan: 'Jatiluhur',
      desa: 'Jatimekar',
      jenis_kolam: 'KJA Jatiluhur',
    })
  );
  assert.ok(
    validateEtalaseInput({
      nama_pembudidaya: 'Dedi',
      kategori_produk: 'Benih',
      komoditas: 'Nila',
      estimasi_tonase_kg: 0,
      ukuran_ekor_per_kg: '5-7 cm',
      tanggal_perkiraan_panen: '2026-12-20',
    })
  );
});
