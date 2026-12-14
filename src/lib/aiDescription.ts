import type { KategoriProdukEnum, KomoditasEnum, SertifikasiEnum } from '../types/database';

export interface DescriptionContext {
  draft?: string | null;
  kategoriProduk: KategoriProdukEnum;
  komoditas: KomoditasEnum;
  komoditasLainnya?: string | null;
  ukuran: string;
  jenisKolam: string;
  kecamatan: string;
  sertifikasi?: SertifikasiEnum;
  namaKelompok?: string;
}

export function resolveCommodityLabel(ctx: Pick<DescriptionContext, 'kategoriProduk' | 'komoditas' | 'komoditasLainnya'>): string {
  const baseFish =
    ctx.komoditas === 'Lainnya' && ctx.komoditasLainnya?.trim()
      ? ctx.komoditasLainnya.trim()
      : ctx.komoditas;
  return ctx.kategoriProduk === 'Benih' ? `Benih ${baseFish}` : `Ikan ${baseFish}`;
}

export function buildDescriptionPrompt(ctx: DescriptionContext): {
  mode: 'refine' | 'generate';
  systemInstruction: string;
  prompt: string;
} {
  const draft = ctx.draft?.trim() ?? '';
  const commodityLabel = resolveCommodityLabel(ctx);
  const certLabel =
    ctx.sertifikasi && ctx.sertifikasi !== 'Belum Ada'
      ? `Tersertifikasi ${ctx.sertifikasi}`
      : 'Belum tersertifikasi resmi';

  const systemInstruction = [
    'Anda adalah asisten penulis deskripsi etalase budidaya perikanan untuk platform MinaKarta Kabupaten Purwakarta.',
    'Tulis dalam Bahasa Indonesia yang sopan, alami, jelas, ringkas (maksimal 1 sampai 2 kalimat), dan menarik bagi calon pembeli.',
    'Jangan gunakan markdown, bullet list, emoji berlebihan, atau tanda kutip pembuka/penutup.',
    'Jangan pernah mengarang fakta, angka, harga, atau sertifikasi yang tidak diberikan dalam konteks.',
  ].join(' ');

  if (draft.length > 0) {
    return {
      mode: 'refine',
      systemInstruction,
      prompt: [
        'Skenario A — Rapikan catatan kasar pembudidaya berikut.',
        'Perbaiki ejaan, huruf kapital, dan tanda baca, lalu rangkum menjadi 1-2 kalimat promosi produk perikanan yang sopan dan informatif tanpa mengarang fakta baru yang tidak ada di teks asli.',
        `Konteks produk: ${commodityLabel} (${ctx.kategoriProduk}), ukuran ${ctx.ukuran || '-'}, wadah ${ctx.jenisKolam}, Kec. ${ctx.kecamatan}.`,
        `Catatan asli pembudidaya: "${draft}"`,
      ].join('\n'),
    };
  }

  return {
    mode: 'generate',
    systemInstruction,
    prompt: [
      'Skenario B — Buat deskripsi otomatis untuk penawaran stok pembudidaya.',
      'Buat 1-2 kalimat deskripsi singkat yang natural, sopan, dan bervariasi berdasarkan konteks berikut:',
      `- Kategori Produk: ${ctx.kategoriProduk}`,
      `- Komoditas: ${commodityLabel}`,
      `- Ukuran: ${ctx.ukuran || (ctx.kategoriProduk === 'Benih' ? 'Siap tebar' : 'Ukuran konsumsi')}`,
      `- Wadah Budidaya: ${ctx.jenisKolam}`,
      `- Lokasi Kecamatan: Kec. ${ctx.kecamatan}, Kab. Purwakarta`,
      `- Status Sertifikasi Mutu: ${certLabel}`,
      'Fokus pada kualitas pemeliharaan, kesiapan panen/pengambilan atau pengiriman, dan ajakan sopan untuk menghubungi via WhatsApp bila sesuai.',
    ].join('\n'),
  };
}

export function cleanGeneratedDescription(raw: string): string {
  return raw
    .trim()
    .replace(/^(Deskripsi|Hasil|Keterangan)\s*:\s*/i, '')
    .replace(/^["'“”`]+|["'“”`]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildLocalFallbackDescription(ctx: DescriptionContext): string {
  const commodityLabel = resolveCommodityLabel(ctx);
  const certPhrase =
    ctx.sertifikasi && ctx.sertifikasi !== 'Belum Ada'
      ? ` dengan standar mutu ${ctx.sertifikasi}`
      : '';
  const sizePhrase = ctx.ukuran.trim() ? ` ukuran ${ctx.ukuran.trim()}` : '';

  if (ctx.kategoriProduk === 'Benih') {
    return `${commodityLabel}${sizePhrase} sehat dan lincah hasil pemeliharaan di ${ctx.jenisKolam}, Kec. ${ctx.kecamatan}${certPhrase}. Siap dikirim dengan pengemasan oksigen aman untuk pembesaran.`;
  }

  return `${commodityLabel} segar${sizePhrase} hasil budidaya ${ctx.jenisKolam} di Kec. ${ctx.kecamatan}${certPhrase}. Siap melayani pengambilan langsung di lokasi maupun pemesanan partai sesuai kesepakatan.`;
}

export async function requestAiStockDescription(
  ctx: DescriptionContext,
  timeoutMs = 8000
): Promise<{
  description: string;
  mode: 'refine' | 'generate';
  fromFallback: boolean;
  errorMessage?: string;
}> {
  const isRefine = Boolean(ctx.draft?.trim());
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('/api/gemini/description', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ctx),
      signal: controller.signal,
    });

    const data = (await res.json().catch(() => ({}))) as {
      description?: string;
      mode?: 'refine' | 'generate';
      error?: string;
    };

    if (!res.ok || !data.description) {
      return {
        description: isRefine ? (ctx.draft?.trim() ?? '') : buildLocalFallbackDescription(ctx),
        mode: isRefine ? 'refine' : 'generate',
        fromFallback: true,
        errorMessage: data.error || 'Asisten AI sedang tidak tersedia.',
      };
    }

    return {
      description: cleanGeneratedDescription(data.description),
      mode: data.mode ?? (isRefine ? 'refine' : 'generate'),
      fromFallback: false,
    };
  } catch {
    return {
      description: isRefine ? (ctx.draft?.trim() ?? '') : buildLocalFallbackDescription(ctx),
      mode: isRefine ? 'refine' : 'generate',
      fromFallback: true,
      errorMessage: 'Koneksi ke layanan AI terputus.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}
