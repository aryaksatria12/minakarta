import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallBanner({ variant = 'floating' }: { variant?: 'floating' | 'inline' }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || dismissed) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleAction = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'floating' ? (
        <div
          role="region"
          aria-label="Instal aplikasi MinaKarta"
          className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-md rounded-2xl border border-[#133A2C]/20 bg-white/95 p-3.5 shadow-lg backdrop-blur-md sm:left-auto sm:right-6"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F3E8] text-[#133A2C]">
                <Smartphone className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#133A2C] truncate">
                  Pasang Aplikasi MinaKarta di HP Anda
                </p>
                <p className="text-[11px] text-slate-600 truncate">
                  Akses cepat etalase stok &amp; dasbor panen langsung dari layar utama
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleAction}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#133A2C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                <span>Instal Sekarang</span>
              </button>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                aria-label="Tutup ajakan instalasi"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#133A2C]/15 bg-[#E8F3E8]/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 shrink-0 text-[#133A2C]" aria-hidden="true" />
            <p className="text-xs sm:text-sm font-semibold text-[#133A2C]">
              Pasang Aplikasi MinaKarta di HP Anda untuk update stok lebih cepat dari area kolam.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAction}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#133A2C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
            <span>Instal Sekarang</span>
          </button>
        </div>
      )}

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 id="ios-install-title" className="text-lg font-bold text-[#133A2C]">
              Pasang MinaKarta di iPhone / iPad
            </h3>
            <ol className="mt-3 space-y-2 text-sm text-slate-600 list-decimal pl-5">
              <li>
                Ketuk tombol <strong>Bagikan (Share)</strong> di bilah browser Safari.
              </li>
              <li>
                Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
              </li>
              <li>
                Ketuk <strong>Tambah</strong> untuk menampilkan ikon MinaKarta.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-xl bg-[#133A2C] py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b]"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Mode Offline — Menampilkan data tersimpan</span>
    </div>
  );
}
