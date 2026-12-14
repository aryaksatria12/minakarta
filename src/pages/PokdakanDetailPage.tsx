import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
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
import { useMinaKarta } from '../context/MinaKartaContext';
import {
  buildWhatsAppUrl,
  formatCountEkor,
  formatHargaPerUnit,
  formatStockQuantity,
  formatTanggalPanen,
  formatWeightKg,
} from '../lib/aquaculture';

export function PokdakanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { pokdakanList, etalaseList, logsList } = useMinaKarta();
  const [showQrModal, setShowQrModal] = useState(false);

  const pokdakan = useMemo(
    () => pokdakanList.find((p) => p.id === id) ?? null,
    [pokdakanList, id]
  );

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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      <div>
        <Link
          to="/pokdakan"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#133A2C] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali ke Direktori Pokdakan</span>
        </Link>
      </div>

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
          {pokdakan.latitude && pokdakan.longitude ? (
            <PetaSebaran
              pokdakanList={[pokdakan]}
              etalaseList={activeStocks}
              heightClass="h-full min-h-[280px]"
              center={[pokdakan.latitude, pokdakan.longitude]}
              zoom={12}
            />
          ) : (
            <div className="flex h-full min-h-[280px] items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
              Koordinat titik kolam belum ditambahkan oleh kelompok ini.
            </div>
          )}
        </div>
      </div>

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
