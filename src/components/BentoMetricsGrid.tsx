import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import { formatCountEkor, formatTonase, formatWeightKg } from '../lib/aquaculture';
import { GENERATED_IMAGES } from '../lib/constants';
import type { BentoMetrics, DistrictStockStat } from '../lib/aquaculture';

interface BentoMetricsGridProps {
  metrics: BentoMetrics;
  topDistricts?: DistrictStockStat[];
  onSelectDistrict?: (kecamatan: string) => void;
}

export function BentoMetricsGrid({
  metrics,
  topDistricts = [],
  onSelectDistrict,
}: BentoMetricsGridProps) {
  return (
    <section aria-labelledby="bento-heading" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      {/* 2-Column Editorial Header */}
      <div className="grid gap-4 md:grid-cols-12 md:items-end mb-8">
        <div className="md:col-span-6">
          <p className="text-xs font-semibold tracking-wide text-[#133A2C]">
            Catatan Panen Anggota
          </p>
          <h2
            id="bento-heading"
            className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#133A2C] text-balance"
          >
            Gambaran Potensi &amp; Aktivitas Budidaya
          </h2>
        </div>
        <div className="md:col-span-6">
          <p className="text-sm sm:text-base leading-relaxed text-slate-600">
            Angka di bawah ini merupakan akumulasi estimasi stok dan catatan panen yang dilaporkan
            secara mandiri oleh kelompok pembudidaya aktif yang tergabung di jejaring MinaKarta.
          </p>
        </div>
      </div>

      {/* Asymmetric Bento Grid */}
      <div className="grid gap-5 md:grid-cols-12">
        {/* Card 01: Estimasi Stok Siap Panen (Konsumsi vs Benih terpisah) */}
        <div className="relative overflow-hidden rounded-3xl bg-[#133A2C] md:col-span-7 min-h-[260px] flex flex-col justify-between p-6 sm:p-8 text-white shadow-sm">
          <img
            src={GENERATED_IMAGES.bentoKolam}
            alt="Kolam budidaya ikan air tawar Purwakarta"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/65"
            aria-hidden="true"
          />
          <div className="relative flex items-center justify-between">
            <span className="text-xs font-mono-tabular font-semibold tracking-wider text-white">
              01
            </span>
            <span className="rounded-lg bg-black/50 px-2.5 py-1 text-xs font-semibold text-[#4ade80] backdrop-blur-xs">
              Stok Siap Panen Aktif
            </span>
          </div>
          <div className="relative mt-8 grid gap-5 sm:grid-cols-2 sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Ikan Konsumsi Siap Panen
              </p>
              <p className="mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight font-mono-tabular">
                {formatTonase(metrics.stokSiapPanenKonsumsiKg)}
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-200 font-mono-tabular">
                {formatWeightKg(metrics.stokSiapPanenKonsumsiKg)} dilaporkan anggota
              </p>
            </div>
            <div className="border-t border-white/15 pt-4 sm:border-t-0 sm:border-l sm:pl-5 sm:pt-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-200">
                Benih Ikan Siap Tebar
              </p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight font-mono-tabular text-sky-100">
                {formatCountEkor(metrics.stokSiapPanenBenihEkor)}
              </p>
              <p className="mt-1 text-xs text-slate-200">
                Stok benih siap tebar dari unit pembenihan
              </p>
            </div>
          </div>
        </div>

        {/* Card 02: Kelompok Bergabung & Sebaran Kecamatan */}
        <div className="relative overflow-hidden rounded-3xl bg-[#133A2C] md:col-span-5 min-h-[260px] flex flex-col justify-between p-6 sm:p-8 text-white shadow-sm">
          <img
            src={GENERATED_IMAGES.bentoPanen}
            alt="Panen ikan segar pembudidaya Purwakarta"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/65"
            aria-hidden="true"
          />
          <div className="relative flex items-center justify-between">
            <span className="text-xs font-mono-tabular font-semibold tracking-wider text-white">
              02
            </span>
            <span className="rounded-lg bg-black/50 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
              Jejaring Wilayah
            </span>
          </div>
          <div className="relative mt-10 grid grid-cols-2 gap-4">
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold font-mono-tabular">
                {metrics.jumlahPokdakanAktif}
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-200">
                Kelompok pembudidaya terverifikasi
              </p>
            </div>
            <div>
              <p className="text-3xl sm:text-4xl font-extrabold font-mono-tabular">
                {metrics.jumlahKecamatanAktif}
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-200">
                Kecamatan di Kab. Purwakarta
              </p>
            </div>
          </div>
        </div>

        {/* Card 03: Total Panen Terjual Tercatat */}
        <div className="rounded-3xl bg-[#133A2C] md:col-span-6 p-6 sm:p-8 text-white shadow-sm flex flex-col justify-between min-h-[230px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-tabular font-semibold tracking-wider text-[#E8F3E8]/80">
              03
            </span>
            <span className="text-xs text-[#E8F3E8]/80">Catatan Realisasi Panen</span>
          </div>

          <div className="my-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-[#E8F3E8]/80">Realisasi Ikan Konsumsi</p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight font-mono-tabular text-white">
                {formatTonase(metrics.totalPanenKonsumsiKg)}
              </p>
              <p className="mt-0.5 text-xs text-slate-300 font-mono-tabular">
                {formatWeightKg(metrics.totalPanenKonsumsiKg)} tercatat terjual
              </p>
            </div>
            <div className="border-t border-white/15 pt-3 sm:border-t-0 sm:border-l sm:pl-4 sm:pt-0">
              <p className="text-xs font-semibold text-sky-200">Realisasi Benih Ikan</p>
              <p className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight font-mono-tabular text-sky-100">
                {formatCountEkor(metrics.totalPanenBenihEkor)}
              </p>
              <p className="mt-0.5 text-xs text-slate-300">Tersalurkan ke pembudidaya</p>
            </div>
          </div>

          <div className="border-t border-white/15 pt-4">
            <p className="text-xs font-semibold text-[#E8F3E8]">
              3 Komoditas Konsumsi Terbanyak Dipanen
            </p>
            {metrics.topKomoditas.length > 0 ? (
              <div className="mt-2.5 grid grid-cols-3 gap-3">
                {metrics.topKomoditas.map((row) => (
                  <div key={row.komoditas}>
                    <p className="text-xs text-slate-300 truncate">{row.komoditas}</p>
                    <p className="text-sm font-bold text-white font-mono-tabular">
                      {formatWeightKg(row.totalKg)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-300">Belum ada catatan panen tercatat.</p>
            )}
          </div>
        </div>

        {/* Card 04: Ajakan Pembudidaya Purwakarta */}
        <div className="rounded-3xl bg-[#E8F3E8] md:col-span-6 p-6 sm:p-8 text-[#133A2C] border border-[#133A2C]/10 flex flex-col justify-between min-h-[230px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono-tabular font-semibold tracking-wider text-[#133A2C]/70">
              04
            </span>
            <span className="text-xs font-semibold text-[#133A2C]/75">Terbuka untuk Anggota</span>
          </div>

          <div className="my-5 space-y-2">
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-balance">
              Punya Stok Ikan atau Benih Siap Panen di Purwakarta?
            </h3>
            <p className="text-sm leading-relaxed text-[#133A2C]/80">
              Daftarkan kelompok atau unit pembenihan Anda agar jadwal panen, estimasi tonase, dan
              stok benih dapat langsung ditemukan oleh calon pembeli tanpa perantara.
            </p>
          </div>

          <div>
            <Link
              to="/login?tab=register"
              className="inline-flex items-center gap-2 rounded-xl bg-[#133A2C] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1a4e3b] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A2C]"
            >
              <span>Gabung Jejaring MinaKarta</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Card 05: Grafik Top 5 Kecamatan Purwakarta (Klik untuk Filter Etalase) */}
        <div className="rounded-3xl border border-slate-200 bg-white md:col-span-12 p-6 sm:p-7 shadow-sm">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-5">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono-tabular font-semibold text-[#133A2C]/70">
                <span>05</span>
                <span aria-hidden="true">·</span>
                <span>Sentra Stok Aktif Purwakarta</span>
              </div>
              <h3 className="mt-1 text-lg sm:text-xl font-extrabold text-[#133A2C]">
                5 Kecamatan dengan Estimasi Stok Aktif Terbanyak
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              Klik salah satu kecamatan untuk langsung menyaring daftar stok di bawah
            </p>
          </div>

          {topDistricts.length === 0 ? (
            <p className="text-sm text-slate-500">
              Belum ada stok aktif yang dilaporkan oleh kelompok terverifikasi.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-5">
              {topDistricts.map((dist, idx) => (
                <button
                  key={dist.kecamatan}
                  type="button"
                  onClick={() => onSelectDistrict?.(dist.kecamatan)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 text-left transition-colors hover:border-[#133A2C] hover:bg-[#E8F3E8]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A2C]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono-tabular font-bold text-[#133A2C]">
                        #{idx + 1}
                      </span>
                      <span className="text-xs font-mono-tabular font-bold text-[#16A34A]">
                        {dist.sharePercent}%
                      </span>
                    </div>
                    <p className="mt-1.5 flex items-center gap-1 text-sm font-extrabold text-[#133A2C] group-hover:underline">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="truncate">Kec. {dist.kecamatan}</span>
                    </p>
                    <p className="mt-1 text-xs font-semibold text-slate-700 font-mono-tabular">
                      {dist.totalKonsumsiKg > 0
                        ? formatWeightKg(dist.totalKonsumsiKg)
                        : formatCountEkor(dist.totalBenihEkor)}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono-tabular">
                      {dist.activeCount} penawaran aktif
                    </p>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#133A2C] transition-all duration-300 group-hover:bg-[#16A34A]"
                      style={{ width: `${dist.barWidthPercent}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
