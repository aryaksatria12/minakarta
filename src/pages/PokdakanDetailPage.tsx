import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  Eye,
  Heart,
  Layers,
  MapPin,
  MessageCircle,
  QrCode,
  User,
  Waves,
} from 'lucide-react';
import { CertificationBadge } from '../components/CertificationBadge';
import { KartuQRPokdakan } from '../components/KartuQRPokdakan';
import { PetaSebaran } from '../components/PetaSebaran';
import { ProductCard } from '../components/ProductCard';
import { useBookmarks } from '../hooks/useBookmarks';
import { useMinaKarta } from '../context/MinaKartaContext';
import {
  buildWhatsAppUrl,
  formatCountEkor,
  formatHargaPerUnit,
  formatStockQuantity,
  formatTanggalPanen,
  formatWeightKg,
  isPokdakanActivelyUpdating,
  isProfileComplete,
} from '../lib/aquaculture';

export function PokdakanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { pokdakanList, etalaseList, logsList, recordPokdakanView } = useMinaKarta();
  const { isPokdakanSaved, togglePokdakanBookmark } = useBookmarks();
  const [showQrModal, setShowQrModal] = useState(false);

  const pokdakan = useMemo(
    () => pokdakanList.find((p) => p.id === id) ?? null,
    [pokdakanList, id]
  );

  useEffect(() => {
    if (pokdakan?.id) {
      recordPokdakanView(pokdakan.id);
    }
  }, [pokdakan?.id, recordPokdakanView]);

  const activeStocks = useMemo(() => {
    if (!pokdakan) return [];
    return etalaseList
      .filter((e) => e.pokdakan_id === pokdakan.id && e.status_panen !== 'TERJUAL')
      .map((e) => ({ ...e, pokdakan }));
  }, [etalaseList, pokdakan]);

  const harvestLogs = useMemo(() => {
    if (!pokdakan) return [];
    return logsList.filter((l) => l.pokdakan_id === pokdakan.id);
  }, [logsList, pokdakan]);

  if (!pokdakan) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#133A2C]">Profil Pokdakan Tidak Ditemukan</h1>
        <p className="mt-2 text-sm text-slate-600">
          Kelompok pembudidaya yang Anda cari belum terdaftar atau tautan tidak valid.
        </p>
        <Link
          to="/pokdakan"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#133A2C] px-4 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Direktori</span>
        </Link>
      </div>
    );
  }

  const totalStokKonsumsiKg = activeStocks
    .filter((s) => (s.kategori_produk ?? 'Konsumsi') === 'Konsumsi')
    .reduce((acc, s) => acc + s.estimasi_tonase_kg, 0);
  const totalStokBenihEkor = activeStocks
    .filter((s) => s.kategori_produk === 'Benih')
    .reduce((acc, s) => acc + s.estimasi_tonase_kg, 0);

  const totalRealisasiKonsumsiKg = harvestLogs
    .filter((l) => (l.kategori_produk ?? 'Konsumsi') === 'Konsumsi')
    .reduce((acc, l) => acc + l.berat_terjual_kg, 0);
  const totalRealisasiBenihEkor = harvestLogs
    .filter((l) => l.kategori_produk === 'Benih')
    .reduce((acc, l) => acc + l.berat_terjual_kg, 0);

  const firstStock = activeStocks[0];
  const firstCat = firstStock?.kategori_produk ?? 'Konsumsi';
  const waUrl = buildWhatsAppUrl({
    noWa: pokdakan.no_wa,
    namaKelompok: pokdakan.nama_kelompok,
    kecamatan: pokdakan.kecamatan,
    komoditas: firstStock?.komoditas ?? 'ikan budidaya',
    estimasiJumlah:
      firstStock?.estimasi_tonase_kg ??
      (totalStokKonsumsiKg > 0 ? totalStokKonsumsiKg : totalStokBenihEkor),
    kategoriProduk: firstCat,
  });

  const complete = isProfileComplete(pokdakan);
  const activeUpdate = isPokdakanActivelyUpdating(pokdakan.id, etalaseList);
  const isSaved = isPokdakanSaved(pokdakan.id);
  const hasCapacityDetails = Boolean(
    (pokdakan.segmen_usaha && pokdakan.segmen_usaha.length > 0) ||
      (pokdakan.komoditas_utama && pokdakan.komoditas_utama.length > 0) ||
      pokdakan.jumlah_wadah ||
      pokdakan.luas_area_m2 ||
      pokdakan.kapasitas_produksi ||
      (pokdakan.fasilitas && pokdakan.fasilitas.length > 0)
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/pokdakan"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#133A2C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Direktori Pokdakan</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 font-mono-tabular">
            <Eye className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <span>{pokdakan.jumlah_dilihat ?? 0} kali dilihat</span>
          </span>
          <button
            type="button"
            onClick={() => togglePokdakanBookmark(pokdakan.id)}
            aria-pressed={isSaved}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              isSaved
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`}
              aria-hidden="true"
            />
            <span>{isSaved ? 'Tersimpan' : 'Simpan Pokdakan'}</span>
          </button>
        </div>
      </div>

      {/* Top Cover Banner when foto_profil_url is available */}
      {pokdakan.foto_profil_url && (
        <div className="relative h-56 sm:h-72 w-full overflow-hidden rounded-3xl border border-slate-200 bg-[#133A2C] shadow-sm">
          <img
            src={pokdakan.foto_profil_url}
            alt={`Foto lokasi budidaya ${pokdakan.nama_kelompok}`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute bottom-5 left-6 right-6 text-white">
            <p className="text-xs font-semibold text-emerald-300">
              {pokdakan.jenis_kolam} · Kec. {pokdakan.kecamatan}, Kab. Purwakarta
            </p>
            <p className="mt-0.5 text-xl sm:text-2xl font-extrabold">{pokdakan.nama_kelompok}</p>
          </div>
        </div>
      )}

      {/* Header & Mini Map Split */}
      <div className="grid gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
              <span className="font-mono-tabular font-semibold text-[#133A2C]">
                {pokdakan.kode_kelompok}
              </span>
              <span aria-hidden="true">·</span>
              <span>{pokdakan.tipe_pelaku ?? 'Kelompok'}</span>
              <span aria-hidden="true">·</span>
              <span>{pokdakan.jenis_kolam}</span>
              {pokdakan.is_verified && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#133A2C]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                    Terverifikasi Jejaring
                  </span>
                </>
              )}
              {complete && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                    <Award className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                    Profil Lengkap 100%
                  </span>
                </>
              )}
              {activeUpdate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                    Aktif Update
                  </span>
                </>
              )}
              <CertificationBadge
                sertifikasi={pokdakan.sertifikasi}
                nomorSertifikat={pokdakan.nomor_sertifikat}
                showNumber
              />
            </div>

            <h1 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-[#133A2C]">
              {pokdakan.nama_kelompok}
            </h1>

            <div className="mt-4 space-y-2 text-sm text-slate-600">
              <p className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {pokdakan.alamat_lengkap ? `${pokdakan.alamat_lengkap}, ` : ''}Desa{' '}
                  {pokdakan.desa}, Kec. {pokdakan.kecamatan}, Kab. Purwakarta
                </span>
              </p>
              <p className="flex items-center gap-2">
                <User className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>Pengelola / Ketua: {pokdakan.nama_ketua}</span>
              </p>
              <p className="flex items-center gap-2">
                <Waves className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                <span>Wadah Budidaya: {pokdakan.jenis_kolam}</span>
              </p>
              {pokdakan.tanggal_terdata && (
                <p className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>
                    Terdata sejak:{' '}
                    <span className="font-mono-tabular">
                      {formatTanggalPanen(pokdakan.tanggal_terdata)}
                    </span>
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5">
            <div>
              <p className="text-xs text-slate-500">Total Stok Aktif Dilaporkan</p>
              <div className="mt-0.5 space-y-0.5">
                {(totalStokKonsumsiKg > 0 || totalStokBenihEkor === 0) && (
                  <p className="text-lg sm:text-xl font-extrabold text-[#133A2C] font-mono-tabular">
                    {formatWeightKg(totalStokKonsumsiKg)}
                  </p>
                )}
                {totalStokBenihEkor > 0 && (
                  <p className="text-lg sm:text-xl font-extrabold text-sky-800 font-mono-tabular">
                    {formatCountEkor(totalStokBenihEkor)}
                  </p>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Riwayat Realisasi Panen</p>
              <div className="mt-0.5 space-y-0.5">
                {(totalRealisasiKonsumsiKg > 0 || totalRealisasiBenihEkor === 0) && (
                  <p className="text-lg sm:text-xl font-extrabold text-slate-900 font-mono-tabular">
                    {formatWeightKg(totalRealisasiKonsumsiKg)}
                  </p>
                )}
                {totalRealisasiBenihEkor > 0 && (
                  <p className="text-lg sm:text-xl font-extrabold text-sky-800 font-mono-tabular">
                    {formatCountEkor(totalRealisasiBenihEkor)}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#133A2C] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
              <span>Hubungi Langsung via WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-5 py-3 text-sm font-semibold text-[#133A2C] hover:bg-[#E8F3E8] whitespace-nowrap"
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              <span>Kartu Profil &amp; QR Code</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          {pokdakan.latitude !== null &&
          pokdakan.latitude !== undefined &&
          pokdakan.longitude !== null &&
          pokdakan.longitude !== undefined &&
          Number.isFinite(Number(pokdakan.latitude)) &&
          Number.isFinite(Number(pokdakan.longitude)) ? (
            <PetaSebaran
              pokdakanList={[pokdakan]}
              etalaseList={activeStocks}
              heightClass="h-[320px] lg:h-full min-h-[300px]"
              center={[Number(pokdakan.latitude), Number(pokdakan.longitude)]}
              zoom={15}
              showCommodityFilter={false}
            />
          ) : (
            <div className="flex h-full min-h-[300px] items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
              Koordinat titik kolam belum ditambahkan oleh kelompok ini.
            </div>
          )}
        </div>
      </div>

      {/* Kapasitas, Segmen Usaha & Fasilitas Layanan */}
      {hasCapacityDetails && (
        <section
          aria-labelledby="kapasitas-heading"
          className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6"
        >
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-[#133A2C]" aria-hidden="true" />
            <h2 id="kapasitas-heading" className="text-lg font-extrabold text-[#133A2C]">
              Kapasitas Produksi, Segmen Usaha &amp; Fasilitas Layanan
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">Segmen Usaha</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {pokdakan.segmen_usaha && pokdakan.segmen_usaha.length > 0
                  ? pokdakan.segmen_usaha.join(' · ')
                  : 'Belum dilengkapi'}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500">Komoditas Utama</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {pokdakan.komoditas_utama && pokdakan.komoditas_utama.length > 0
                  ? pokdakan.komoditas_utama.join(' · ')
                  : 'Belum dilengkapi'}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500">Skala Wadah &amp; Luas Area</p>
              <p className="mt-1 text-sm font-semibold text-slate-900 font-mono-tabular">
                {pokdakan.jumlah_wadah ? `${pokdakan.jumlah_wadah} Kolam/Petak` : '-'}
                {pokdakan.jumlah_wadah && pokdakan.luas_area_m2 ? ' · ' : ''}
                {pokdakan.luas_area_m2
                  ? `${new Intl.NumberFormat('id-ID').format(pokdakan.luas_area_m2)} m²`
                  : !pokdakan.jumlah_wadah
                    ? 'Belum dilengkapi'
                    : ''}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500">Estimasi Kapasitas Produksi</p>
              <p className="mt-1 text-sm font-semibold text-[#133A2C]">
                {pokdakan.kapasitas_produksi || 'Belum dilengkapi'}
              </p>
            </div>
          </div>

          {pokdakan.fasilitas && pokdakan.fasilitas.length > 0 && (
            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-500 mb-2">Fasilitas Layanan</p>
              <div className="flex flex-wrap gap-2">
                {pokdakan.fasilitas.map((fas) => (
                  <span
                    key={fas}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-[#E8F3E8] px-3 py-1.5 text-xs font-semibold text-[#133A2C]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                    <span>{fas}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Active Etalase Listings */}
      <section aria-labelledby="profil-stok-heading">
        <h2 id="profil-stok-heading" className="text-xl font-extrabold text-[#133A2C] mb-4">
          Stok &amp; Jadwal Panen Aktif ({activeStocks.length})
        </h2>
        {activeStocks.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Kelompok ini belum menayangkan stok panen aktif saat ini.
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {activeStocks.map((item) => (
              <ProductCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Portfolio / Realized Harvest History */}
      <section aria-labelledby="profil-riwayat-heading">
        <h2 id="profil-riwayat-heading" className="text-xl font-extrabold text-[#133A2C] mb-4">
          Portofolio Riwayat Panen Dibagikan
        </h2>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {harvestLogs.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Belum ada catatan realisasi panen yang dibagikan.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Tanggal Panen</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3">Komoditas</th>
                    <th className="px-4 py-3">Pembudidaya</th>
                    <th className="px-4 py-3 text-right">Volume Terjual</th>
                    <th className="px-4 py-3 text-right">Harga Jual</th>
                    <th className="px-4 py-3">Tujuan Pasar / Pembeli</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {harvestLogs.map((log) => {
                    const cat = log.kategori_produk ?? 'Konsumsi';
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 text-slate-700 font-mono-tabular whitespace-nowrap">
                          {formatTanggalPanen(log.tanggal_panen)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
                              cat === 'Benih'
                                ? 'bg-sky-50 text-sky-800'
                                : 'bg-[#E8F3E8] text-[#133A2C]'
                            }`}
                          >
                            {cat}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-[#133A2C]">{log.komoditas}</td>
                        <td className="px-4 py-3 text-slate-600">{log.nama_pembudidaya}</td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-900 font-mono-tabular whitespace-nowrap">
                          {formatStockQuantity(log.berat_terjual_kg, cat)}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-700 font-mono-tabular whitespace-nowrap">
                          {formatHargaPerUnit(log.harga_jual_per_kg, cat)}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{log.pembeli_tujuan}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <KartuQRPokdakan
        pokdakan={pokdakan}
        isOpen={showQrModal}
        onClose={() => setShowQrModal(false)}
      />
    </div>
  );
}
