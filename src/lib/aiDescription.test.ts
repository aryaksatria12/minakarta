import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDescriptionPrompt,
  buildLocalFallbackDescription,
  cleanGeneratedDescription,
  resolveCommodityLabel,
} from './aiDescription';

test('resolveCommodityLabel distinguishes Ikan Konsumsi, Benih, and Lainnya', () => {
  assert.equal(
    resolveCommodityLabel({ kategoriProduk: 'Konsumsi', komoditas: 'Nila' }),
    'Ikan Nila'
  );
  assert.equal(
    resolveCommodityLabel({ kategoriProduk: 'Benih', komoditas: 'Gurame' }),
    'Benih Gurame'
  );
  assert.equal(
    resolveCommodityLabel({
      kategoriProduk: 'Konsumsi',
      komoditas: 'Lainnya',
      komoditasLainnya: 'Sidat',
    }),
    'Ikan Sidat'
  );
});

test('buildDescriptionPrompt switches cleanly between Scenario A (refine) and Scenario B (generate)', () => {
  const refine = buildDescriptionPrompt({
    draft: 'nila seger kja jatiluhur bisa ambil besok pagi',
    kategoriProduk: 'Konsumsi',
    komoditas: 'Nila',
    ukuran: '8-10 ekor/kg',
    jenisKolam: 'KJA Jatiluhur',
    kecamatan: 'Jatiluhur',
    sertifikasi: 'CBIB',
  });
  assert.equal(refine.mode, 'refine');
  assert.match(refine.prompt, /Skenario A/);
  assert.match(refine.prompt, /nila seger kja jatiluhur/);

  const generate = buildDescriptionPrompt({
    draft: '   ',
    kategoriProduk: 'Benih',
    komoditas: 'Lele',
    ukuran: '5-7 cm',
    jenisKolam: 'Kolam Terpal',
    kecamatan: 'Plered',
    sertifikasi: 'CPIB',
  });
  assert.equal(generate.mode, 'generate');
  assert.match(generate.prompt, /Skenario B/);
  assert.match(generate.prompt, /Benih Lele/);
  assert.match(generate.prompt, /Tersertifikasi CPIB/);
});

test('cleanGeneratedDescription strips quotes and leading labels', () => {
  assert.equal(
    cleanGeneratedDescription('Deskripsi: "Ikan Nila segar siap panen di Jatiluhur."'),
    'Ikan Nila segar siap panen di Jatiluhur.'
  );
});

test('buildLocalFallbackDescription produces context-aware Indonesian fallback for Konsumsi and Benih', () => {
  const konsumsi = buildLocalFallbackDescription({
    kategoriProduk: 'Konsumsi',
    komoditas: 'Nila',
    ukuran: '8-10 ekor/kg',
    jenisKolam: 'KJA Jatiluhur',
    kecamatan: 'Jatiluhur',
    sertifikasi: 'CBIB',
  });
  assert.match(konsumsi, /Ikan Nila segar ukuran 8-10 ekor\/kg/);
  assert.match(konsumsi, /standar mutu CBIB/);

  const benih = buildLocalFallbackDescription({
    kategoriProduk: 'Benih',
    komoditas: 'Gurame',
    ukuran: '5-7 cm',
    jenisKolam: 'Kolam Terpal',
    kecamatan: 'Wanayasa',
    sertifikasi: 'Belum Ada',
  });
  assert.match(benih, /Benih Gurame ukuran 5-7 cm/);
  assert.match(benih, /pengemasan oksigen/);
});
