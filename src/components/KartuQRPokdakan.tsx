import { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download, MapPin, MessageCircle, X } from 'lucide-react';
import type { Pokdakan } from '../types/database';
import { hasValidCertification } from '../lib/aquaculture';
import { BrandLogo } from './BrandLogo';
import { CertificationBadge } from './CertificationBadge';

interface KartuQRPokdakanProps {
  pokdakan: Pokdakan;
  isOpen: boolean;
  onClose: () => void;
}

export function KartuQRPokdakan({ pokdakan, isOpen, onClose }: KartuQRPokdakanProps) {
  const qrCanvasWrapperRef = useRef<HTMLDivElement | null>(null);

  if (!isOpen) return null;

  const publicUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/pokdakan/${pokdakan.id}`
      : `https://minakarta.id/pokdakan/${pokdakan.id}`;

  const safeFileSlug = pokdakan.nama_kelompok
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '-');

  const handleDownloadPng = () => {
    const sourceQrCanvas = qrCanvasWrapperRef.current?.querySelector('canvas');
    if (!sourceQrCanvas) return;

    // Compose a crisp printable card image in PNG (720 x 960) containing branding, QR, & Pokdakan info
    const out = document.createElement('canvas');
    out.width = 720;
    out.height = 960;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    // White card background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, out.width, out.height);

    // Top dark green header banner (#133A2C)
    ctx.fillStyle = '#133A2C';
    ctx.fillRect(0, 0, out.width, 170);

    // Outer subtle border
    ctx.strokeStyle = '#133A2C';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, out.width - 10, out.height - 10);

    // Header Title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MinaKarta', out.width / 2, 78);

    ctx.fillStyle = '#A7F3D0';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('Kabupaten Purwakarta · Kartu Profil Digital', out.width / 2, 122);

    // White container & QR Code centered
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(150, 215, 420, 420);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(150, 215, 420, 420);

    ctx.drawImage(sourceQrCanvas, 180, 245, 360, 360);

    // Pokdakan Name
    ctx.fillStyle = '#133A2C';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(pokdakan.nama_kelompok, out.width / 2, 700, 640);

    // Desa & Kecamatan
    ctx.fillStyle = '#334155';
    ctx.font = '500 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Desa ${pokdakan.desa}, Kec. ${pokdakan.kecamatan}, Kab. Purwakarta`,
      out.width / 2,
      748,
      640
    );

    // Certification Pill if certified
    if (hasValidCertification(pokdakan)) {
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(190, 774, 340, 44);
      ctx.fillStyle = '#0C4A6E';
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      const certLabel = pokdakan.nomor_sertifikat
        ? `Tersertifikasi ${pokdakan.sertifikasi} · ${pokdakan.nomor_sertifikat}`
        : `Tersertifikasi ${pokdakan.sertifikasi}`;
      ctx.fillText(certLabel, out.width / 2, 803, 320);
    }

    // Bottom instruction line
    ctx.fillStyle = '#64748B';
    ctx.font = '500 21px system-ui, -apple-system, sans-serif';
    ctx.fillText('Scan untuk melihat jadwal panen & stok ikan terkini', out.width / 2, 895);

    const pngUrl = out.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `QR-MinaKarta-${safeFileSlug || pokdakan.kode_kelompok}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const shareText = `Halo! Cek jadwal panen dan stok ikan terkini dari ${pokdakan.nama_kelompok} (Kec. ${pokdakan.kecamatan}, Kab. Purwakarta) di MinaKarta: ${publicUrl}`;
  const waShareUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup modal QR Code"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <h2 id="qr-modal-title" className="text-lg font-extrabold text-[#133A2C] pr-8">
          Kartu Profil Digital &amp; QR Code
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Cetak atau bagikan kartu QR ini agar pembeli dapat memindai stok panen terbaru secara langsung.
        </p>

        {/* Branded Framed QR Card */}
        <div className="mt-4 overflow-hidden rounded-2xl border-2 border-[#133A2C] bg-white shadow-sm">
          <div className="bg-[#133A2C] px-5 py-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BrandLogo inverted />
            </div>
            <span className="text-xs font-semibold text-[#A7F3D0]">Kabupaten Purwakarta</span>
          </div>

          <div className="px-5 py-6 text-center space-y-4">
            <div
              ref={qrCanvasWrapperRef}
              className="mx-auto inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <QRCodeCanvas
                value={publicUrl}
                size={196}
                bgColor="#FFFFFF"
                fgColor="#133A2C"
                level="M"
              />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold text-[#133A2C] leading-snug">
                {pokdakan.nama_kelompok}
              </h3>
              <p className="inline-flex items-center justify-center gap-1.5 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>
                  Desa {pokdakan.desa}, Kec. {pokdakan.kecamatan}, Kab. Purwakarta
                </span>
              </p>
              <div className="pt-1 flex justify-center">
                <CertificationBadge
                  sertifikasi={pokdakan.sertifikasi}
                  nomorSertifikat={pokdakan.nomor_sertifikat}
                  showNumber
                />
              </div>
            </div>

            <p className="border-t border-slate-100 pt-3 text-xs font-medium text-slate-500">
              Scan untuk melihat jadwal panen &amp; stok ikan terkini
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#133A2C] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            <span>Unduh Gambar QR (.PNG)</span>
          </button>

          <a
            href={waShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            <span>Bagikan ke WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
