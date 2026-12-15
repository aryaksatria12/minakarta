import { useEffect, useRef, useState } from 'react';
import { Download, Loader2, X } from 'lucide-react';
import {
  formatHargaPerUnit,
  formatStockQuantity,
  formatTanggalPanen,
  getEffectiveEtalaseContact,
  getEffectiveEtalaseLocation,
  hasValidCertification,
} from '../lib/aquaculture';
import { STATUS_LABELS } from '../lib/constants';
import type { EtalaseProduksi, Pokdakan } from '../types/database';

interface PosterStatusWAModalProps {
  item: EtalaseProduksi | null;
  pokdakan: Pokdakan;
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function loadCorsImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function PosterStatusWAModal({ item, pokdakan, onClose }: PosterStatusWAModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    if (!item || !canvasRef.current) return;
    let cancelled = false;

    const renderPoster = async () => {
      setRendering(true);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const W = 1080;
      const H = 1920;
      canvas.width = W;
      canvas.height = H;

      const category = item.kategori_produk ?? 'Konsumsi';
      const isBenih = category === 'Benih';
      const commodityName =
        item.komoditas === 'Lainnya' && item.komoditas_lainnya
          ? item.komoditas_lainnya
          : item.komoditas;
      const titleText = isBenih ? `Benih ${commodityName}` : `Ikan ${commodityName}`;
      const qtyText = formatStockQuantity(item.estimasi_tonase_kg, category);
      const priceText = formatHargaPerUnit(item.harga_per_kg, category);
      const loc = getEffectiveEtalaseLocation(item, pokdakan);
      const waContact = getEffectiveEtalaseContact(item, pokdakan);
      const statusText = STATUS_LABELS[item.status_panen] ?? 'Siap Panen';

      // Background gradient (#133A2C -> #0B261C)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#133A2C');
      bgGrad.addColorStop(0.55, '#174534');
      bgGrad.addColorStop(1, '#0C281E');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Top Brand Header
      ctx.fillStyle = '#4ADE80';
      ctx.font = 'bold 30px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('MINAKARTA · KAB. PURWAKARTA', 72, 108);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Info Stok Panen Pembudidaya', 72, 174);

      // Status Pill
      drawRoundedRect(ctx, 72, 206, 330, 58, 29);
      ctx.fillStyle = isBenih ? '#0284C7' : '#22C55E';
      ctx.fill();
      ctx.fillStyle = isBenih ? '#FFFFFF' : '#052E16';
      ctx.font = '800 26px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(statusText.toUpperCase(), 72 + 165, 244);

      // Category tag
      drawRoundedRect(ctx, 422, 206, 260, 58, 29);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fill();
      ctx.fillStyle = '#E8F3E8';
      ctx.font = '700 25px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(isBenih ? 'BENIH UNGGUL' : 'IKAN KONSUMSI', 422 + 130, 244);

      // Center Photo Frame (936 x 702, 4:3 ratio)
      const imgX = 72;
      const imgY = 304;
      const imgW = 936;
      const imgH = 702;

      const loadedImg = item.foto_url ? await loadCorsImage(item.foto_url) : null;
      if (cancelled) return;

      ctx.save();
      drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 40);
      ctx.clip();

      if (loadedImg) {
        const imgAspect = loadedImg.width / Math.max(1, loadedImg.height);
        const frameAspect = imgW / imgH;
        let sx = 0;
        let sy = 0;
        let sw = loadedImg.width;
        let sh = loadedImg.height;
        if (imgAspect > frameAspect) {
          sw = loadedImg.height * frameAspect;
          sx = (loadedImg.width - sw) / 2;
        } else {
          sh = loadedImg.width / frameAspect;
          sy = (loadedImg.height - sh) / 2;
        }
        ctx.drawImage(loadedImg, sx, sy, sw, sh, imgX, imgY, imgW, imgH);
      } else {
        const photoFallback = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
        photoFallback.addColorStop(0, '#E8F3E8');
        photoFallback.addColorStop(1, '#BCE0C0');
        ctx.fillStyle = photoFallback;
        ctx.fillRect(imgX, imgY, imgW, imgH);

        ctx.fillStyle = '#133A2C';
        ctx.textAlign = 'center';
        ctx.font = '800 66px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(titleText, W / 2, imgY + imgH / 2 - 12);
        ctx.font = '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = '#1E5641';
        ctx.fillText(`${pokdakan.jenis_kolam} · Purwakarta`, W / 2, imgY + imgH / 2 + 48);
      }
      ctx.restore();

      // White Frame Border around Photo
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 40);
      ctx.stroke();

      // Main Details Card
      const cardX = 72;
      const cardY = 1044;
      const cardW = 936;
      const cardH = 590;
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 40);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748B';
      ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(
        `${pokdakan.jenis_kolam.toUpperCase()} · PERKIRAAN PANEN ${formatTanggalPanen(item.tanggal_perkiraan_panen).toUpperCase()}`,
        cardX + 54,
        cardY + 76,
        cardW - 108
      );

      ctx.fillStyle = '#133A2C';
      ctx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(`${titleText} · ${item.ukuran_ekor_per_kg}`, cardX + 54, cardY + 152, cardW - 108);

      // Divider
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cardX + 54, cardY + 190);
      ctx.lineTo(cardX + cardW - 54, cardY + 190);
      ctx.stroke();

      // Metric Columns (Stok & Harga)
      ctx.fillStyle = '#64748B';
      ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('ESTIMASI STOK', cardX + 54, cardY + 244);
      ctx.fillText('ESTIMASI HARGA', cardX + cardW / 2 + 20, cardY + 244);

      ctx.fillStyle = '#0F172A';
      ctx.font = '800 52px "JetBrains Mono", monospace';
      ctx.fillText(qtyText, cardX + 54, cardY + 312, cardW / 2 - 70);

      ctx.fillStyle = '#133A2C';
      ctx.font = '800 42px "JetBrains Mono", monospace';
      ctx.fillText(priceText, cardX + cardW / 2 + 20, cardY + 310, cardW / 2 - 70);

      // Pokdakan & Location Box
      drawRoundedRect(ctx, cardX + 48, cardY + 356, cardW - 96, 188, 28);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();

      ctx.fillStyle = '#133A2C';
      ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
      const groupLines = wrapLines(ctx, pokdakan.nama_kelompok, cardW - 160, 1);
      ctx.fillText(groupLines[0] || pokdakan.nama_kelompok, cardX + 82, cardY + 416);

      ctx.fillStyle = '#475569';
      ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(
        `Desa ${loc.desa}, Kec. ${loc.kecamatan}, Kab. Purwakarta`,
        cardX + 82,
        cardY + 468,
        cardW - 164
      );

      if (hasValidCertification(pokdakan)) {
        ctx.fillStyle = '#0369A1';
        ctx.font = '700 25px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(`Tersertifikasi ${pokdakan.sertifikasi}`, cardX + 82, cardY + 516);
      } else {
        ctx.fillStyle = '#64748B';
        ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillText(`Pengelola: ${item.nama_pembudidaya}`, cardX + 82, cardY + 516);
      }

      // Bottom WhatsApp CTA Strip
      drawRoundedRect(ctx, 72, 1666, 936, 164, 36);
      ctx.fillStyle = '#22C55E';
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#052E16';
      ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('MINAT BELI? HUBUNGI LANGSUNG VIA WHATSAPP', W / 2, 1726);

      ctx.font = '800 50px "JetBrains Mono", monospace';
      ctx.fillText(`+${waContact}`, W / 2, 1794);

      // Footer attribution
      ctx.fillStyle = 'rgba(232,243,232,0.75)';
      ctx.font = '600 24px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('MinaKarta — Jejaring Pembudidaya Ikan Purwakarta', W / 2, 1882);

      if (!cancelled) setRendering(false);
    };

    void renderPoster();
    return () => {
      cancelled = true;
    };
  }, [item, pokdakan]);

  if (!item) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const slug = `${item.komoditas}-${pokdakan.nama_kelompok}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `Poster-WA-MinaKarta-${slug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="poster-wa-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl max-h-[94vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pratinjau poster"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <h2 id="poster-wa-title" className="text-lg font-extrabold text-[#133A2C] pr-8">
          Poster Status WhatsApp (9:16)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Siap dibagikan langsung ke Status WA atau grup pembeli tanpa perlu edit manual.
        </p>

        <div className="mt-4 flex justify-center">
          <div className="relative w-full max-w-[270px] aspect-[9/16] overflow-hidden rounded-2xl border border-slate-200 bg-[#133A2C] shadow-md">
            <canvas ref={canvasRef} className="h-full w-full object-contain" />
            {rendering && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Tutup
          </button>
          <button
            type="button"
            disabled={rendering}
            onClick={handleDownload}
            className="inline-flex flex-[2] items-center justify-center gap-2 rounded-xl bg-[#133A2C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b] disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            <span>Unduh Gambar Poster (.PNG)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
