import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  buildDescriptionPrompt,
  cleanGeneratedDescription,
  type DescriptionContext,
} from './src/lib/aiDescription.ts';
import type { KategoriProdukEnum, KomoditasEnum, SertifikasiEnum } from './src/types/database.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_KOMODITAS = new Set<KomoditasEnum>([
  'Nila',
  'Lele',
  'Patin',
  'Gurame',
  'Ikan Mas',
  'Bawal',
  'Udang',
  'Lainnya',
]);

const ALLOWED_SERTIFIKASI = new Set<SertifikasiEnum>([
  'Belum Ada',
  'CPIB',
  'CBIB',
  'CPIB & CBIB',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/gemini/description', async (req, res) => {
    const apiKey =
      process.env.GEMINI_API_KEY ||
      process.env.VITE_GEMINI_API_KEY ||
      process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(503).json({
        error: 'Layanan AI Gemini belum dikonfigurasi pada server.',
      });
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const kategoriProduk: KategoriProdukEnum =
      body.kategoriProduk === 'Benih' ? 'Benih' : 'Konsumsi';
    const rawKomoditas = typeof body.komoditas === 'string' ? body.komoditas : 'Nila';
    const komoditas: KomoditasEnum = ALLOWED_KOMODITAS.has(rawKomoditas as KomoditasEnum)
      ? (rawKomoditas as KomoditasEnum)
      : 'Nila';
    const rawSertifikasi = typeof body.sertifikasi === 'string' ? body.sertifikasi : 'Belum Ada';
    const sertifikasi: SertifikasiEnum = ALLOWED_SERTIFIKASI.has(rawSertifikasi as SertifikasiEnum)
      ? (rawSertifikasi as SertifikasiEnum)
      : 'Belum Ada';

    const ctx: DescriptionContext = {
      draft: typeof body.draft === 'string' ? body.draft.slice(0, 500) : '',
      kategoriProduk,
      komoditas,
      komoditasLainnya:
        typeof body.komoditasLainnya === 'string' ? body.komoditasLainnya.slice(0, 80) : null,
      ukuran: typeof body.ukuran === 'string' ? body.ukuran.slice(0, 80) : '',
      jenisKolam: typeof body.jenisKolam === 'string' ? body.jenisKolam.slice(0, 80) : 'Kolam',
      kecamatan: typeof body.kecamatan === 'string' ? body.kecamatan.slice(0, 80) : 'Purwakarta',
      sertifikasi,
      namaKelompok:
        typeof body.namaKelompok === 'string' ? body.namaKelompok.slice(0, 120) : undefined,
    };

    const { mode, systemInstruction, prompt } = buildDescriptionPrompt(ctx);

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      const cleaned = cleanGeneratedDescription(response.text ?? '');
      if (!cleaned) {
        return res.status(502).json({
          error: 'Respon AI kosong. Silakan coba lagi.',
        });
      }

      return res.json({ description: cleaned, mode });
    } catch (err) {
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 502;
      let message = 'Gagal menghubungi layanan Gemini AI.';
      if (err instanceof Error && err.message) {
        try {
          const parsed = JSON.parse(err.message) as { error?: { message?: string } };
          message = parsed.error?.message || err.message;
        } catch {
          message = err.message;
        }
      }
      return res.status(status >= 400 && status < 600 ? status : 502).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const enableHmr = process.env.ENABLE_HMR === 'true';
    const vite = await createViteServer({
      plugins: enableHmr
        ? []
        : [
            {
              name: 'minakarta-disable-hmr-ws',
              transform(code, id) {
                if (id.includes('vite/dist/client/client.mjs') || id.endsWith('/@vite/client')) {
                  return code.replace(
                    'const createWebSocketModuleRunnerTransport = (options) => {',
                    'const createWebSocketModuleRunnerTransport = (_options) => ({\n\t\tasync connect() {},\n\t\tdisconnect() {},\n\t\tsend() {}\n\t});\n\tconst _unusedCreateWebSocketModuleRunnerTransport = (options) => {'
                  );
                }
                return null;
              },
            },
          ],
      server: {
        middlewareMode: true,
        hmr: enableHmr,
        ws: enableHmr ? undefined : false,
        watch: enableHmr ? {} : null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`MinaKarta server running at http://0.0.0.0:${port}`);
  });
}

void startServer();
