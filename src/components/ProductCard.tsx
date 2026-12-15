import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Calendar, Heart, MapPin, MessageCircle, Scale, User } from 'lucide-react';
import { useBookmarks } from '../hooks/useBookmarks';
import {
  buildWhatsAppUrl,
  formatHargaPerUnit,
  formatRelativeUpdate,
  formatStockQuantity,
  formatTanggalPanen,
  getEffectiveEtalaseContact,
  getEffectiveEtalaseLocation,
} from '../lib/aquaculture';
import type { EtalaseWithPokdakan } from '../types/database';
import { isStockStaleOver14Days } from '../utils/formatters';
import { CertificationBadge } from './CertificationBadge';
import { FishSpeciesIcon } from './FishSpeciesIcons';
import { StatusLabel } from './StatusLabel';

interface ProductCardProps {
  item: EtalaseWithPokdakan;
}

export function ProductCard({ item }: ProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const { isEtalaseSaved, toggleEtalaseBookmark } = useBookmarks();
  const isSaved = isEtalaseSaved(item.id);

  const category = item.kategori_produk ?? 'Konsumsi';
  const isBenih = category === 'Benih';

  const commodityDisplay =
    item.komoditas === 'Lainnya' && item.komoditas_lainnya
      ? item.komoditas_lainnya
      : item.komoditas;

  const effectiveLoc = getEffectiveEtalaseLocation(item, item.pokdakan);
  const effectiveWa = getEffectiveEtalaseContact(item, item.pokdakan);
  const isStale = isStockStaleOver14Days(item.updated_at);

  const waUrl = buildWhatsAppUrl({
    noWa: effectiveWa,
    namaKelompok: item.pokdakan.nama_kelompok,
    kecamatan: effectiveLoc.kecamatan,
    komoditas: commodityDisplay,
    estimasiJumlah: item.estimasi_tonase_kg,
    kategoriProduk: category,
  });

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5">
      {/* 4:3 Image Frame with corner status tag, category tag & buyer bookmark button */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8F3E8]">
        {item.foto_url && !imgFailed ? (
          <img
            src={item.foto_url}
            alt={`${isBenih ? 'Benih ' : 'Ikan '}${commodityDisplay} dari ${item.pokdakan.nama_kelompok}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#E8F3E8] via-[#d7ebd7] to-[#c4e2c6] p-6 text-center text-[#133A2C]">
            <FishSpeciesIcon
              kind={isBenih ? 'Benih' : item.komoditas}
              className="h-11 w-11 mb-2 opacity-80"
            />
            <span className="text-sm font-semibold">
              {isBenih ? `Benih ${commodityDisplay}` : commodityDisplay}
            </span>
            <span className="text-xs text-[#133A2C]/70">{item.pokdakan.jenis_kolam}</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5 pr-12">
          <StatusLabel status={item.status_panen} overlay />
          <span
            className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold shadow-sm ${
              isBenih
                ? 'border-sky-200 bg-sky-50 text-sky-800'
                : 'border-emerald-200 bg-[#E8F3E8] text-[#133A2C]'
            }`}
          >
            {isBenih ? 'Benih' : 'Konsumsi'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => toggleEtalaseBookmark(item.id)}
          aria-pressed={isSaved}
          aria-label={isSaved ? 'Hapus dari stok tersimpan' : 'Simpan stok ke favorit'}
          title={isSaved ? 'Tersimpan' : 'Simpan stok'}
          className={`absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-xs transition-colors ${
            isSaved
              ? 'border-rose-200 bg-white text-rose-600'
              : 'border-white/70 bg-white/90 text-slate-600 hover:text-rose-600'
          }`}
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs text-slate-500">
          {formatRelativeUpdate(item.updated_at)} · {item.pokdakan.jenis_kolam}
        </p>

        {isStale && (
          <div
            role="note"
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
            <span>Info &gt; 2 minggu lalu, konfirmasi stok via WA</span>
          </div>
        )}

        <h3 className="mt-1.5 text-lg font-bold text-[#133A2C] leading-snug">
          {isBenih ? `Benih ${commodityDisplay}` : commodityDisplay}
          <span className="font-medium text-slate-500"> · {item.ukuran_ekor_per_kg}</span>
        </h3>

        <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-slate-100 pt-3">
          <div>
            <p className="text-xs text-slate-500">
              {isBenih ? 'Estimasi Stok Benih' : 'Estimasi Stok Dilaporkan'}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-base font-bold text-slate-900 font-mono-tabular">
              <Scale className="h-4 w-4 text-[#133A2C]" aria-hidden="true" />
              <span>{formatStockQuantity(item.estimasi_tonase_kg, category)}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500">Estimasi Harga</p>
            <p className="mt-0.5 text-sm font-bold text-[#133A2C] font-mono-tabular">
              {formatHargaPerUnit(item.harga_per_kg, category)}
            </p>
          </div>
        </div>

        <div className="mt-3 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              {isBenih ? 'Siap Tebar / Panen:' : 'Perkiraan Panen:'}{' '}
              <strong className="font-semibold text-slate-800 tabular-nums">
                {formatTanggalPanen(item.tanggal_perkiraan_panen)}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <User className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>
              Pemilik Kolam:{' '}
              <strong className="font-semibold text-slate-800">{item.nama_pembudidaya}</strong>
            </span>
          </div>

          <div className="flex items-start gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  to={`/pokdakan/${item.pokdakan.id}`}
                  className="font-semibold text-[#133A2C] hover:underline"
                >
                  {item.pokdakan.nama_kelompok}
                </Link>
                <CertificationBadge sertifikasi={item.pokdakan.sertifikasi} />
              </div>
              <p className="text-slate-500">
                Desa {effectiveLoc.desa}, Kec. {effectiveLoc.kecamatan}
              </p>
            </div>
          </div>
        </div>

        {item.keterangan && (
          <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-500">
            {item.keterangan}
          </p>
        )}

        <div className="mt-auto pt-4">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#133A2C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1a4e3b] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A2C] focus-visible:ring-offset-2"
          >
            <MessageCircle className="h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
            <span>Hubungi Pembudidaya (WA)</span>
          </a>
        </div>
      </div>
    </article>
  );
}
