import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  Heart,
  MapPin,
  MessageCircle,
  Search,
  Users,
  Waves,
} from 'lucide-react';
import { CertificationBadge } from '../components/CertificationBadge';
import { useBookmarks } from '../hooks/useBookmarks';
import { useMinaKarta } from '../context/MinaKartaContext';
import {
  buildWhatsAppUrl,
  formatCountEkor,
  formatWeightKg,
  isPokdakanActivelyUpdating,
  isProfileComplete,
} from '../lib/aquaculture';
import { KECAMATAN_PURWAKARTA } from '../lib/constants';

export function PokdakanDirectoryPage() {
  const { pokdakanList, etalaseList, logsList } = useMinaKarta();
  const { isPokdakanSaved, togglePokdakanBookmark, savedPokdakanIds } = useBookmarks();
  const [search, setSearch] = useState('');
  const [selectedKecamatan, setSelectedKecamatan] = useState('Semua');
  const [onlySaved, setOnlySaved] = useState(false);

  const verifiedPokdakan = useMemo(() => {
    const query = search.trim().toLowerCase();
    return pokdakanList
      .filter((p) => p.is_verified && !p.is_admin)
      .filter((p) => {
        if (onlySaved && !savedPokdakanIds.includes(p.id)) {
          return false;
        }
        if (selectedKecamatan !== 'Semua' && p.kecamatan !== selectedKecamatan) {
          return false;
        }
        if (query) {
          const text = [
            p.nama_kelompok,
            p.nama_ketua,
            p.desa,
            p.kecamatan,
            p.jenis_kolam,
            p.kode_kelompok,
            p.sertifikasi ?? '',
            ...(p.segmen_usaha ?? []),
            ...(p.komoditas_utama ?? []),
          ]
            .join(' ')
            .toLowerCase();
          return text.includes(query);
        }
        return true;
      });
  }, [pokdakanList, search, selectedKecamatan, onlySaved, savedPokdakanIds]);

  const statsByPokdakan = useMemo(() => {
    const map = new Map<
      string,
      {
        activeCount: number;
        activeKonsumsiKg: number;
        activeBenihEkor: number;
        logKonsumsiKg: number;
        logBenihEkor: number;
      }
    >();

    for (const item of etalaseList) {
      if (item.status_panen === 'TERJUAL') continue;
      const cur = map.get(item.pokdakan_id) ?? {
        activeCount: 0,
        activeKonsumsiKg: 0,
        activeBenihEkor: 0,
        logKonsumsiKg: 0,
        logBenihEkor: 0,
      };
      cur.activeCount += 1;
      if ((item.kategori_produk ?? 'Konsumsi') === 'Benih') {
        cur.activeBenihEkor += item.estimasi_tonase_kg;
      } else {
        cur.activeKonsumsiKg += item.estimasi_tonase_kg;
      }
      map.set(item.pokdakan_id, cur);
    }

    for (const log of logsList) {
      const cur = map.get(log.pokdakan_id) ?? {
        activeCount: 0,
        activeKonsumsiKg: 0,
        activeBenihEkor: 0,
        logKonsumsiKg: 0,
        logBenihEkor: 0,
      };
      if ((log.kategori_produk ?? 'Konsumsi') === 'Benih') {
        cur.logBenihEkor += log.berat_terjual_kg;
      } else {
        cur.logKonsumsiKg += log.berat_terjual_kg;
      }
      map.set(log.pokdakan_id, cur);
    }
    return map;
  }, [etalaseList, logsList]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between mb-8">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#133A2C]">
            Jejaring 17 Kecamatan Purwakarta
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#133A2C]">
            Direktori Kelompok Pembudidaya (Pokdakan)
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Temukan profil kelompok pembudidaya dan unit pembenihan di Kabupaten Purwakarta, foto
            lokasi kolam, kapasitas produksi, status sertifikasi CPIB/CBIB, serta portofolio panen.
          </p>
        </div>
        <Link
          to="/login?tab=register"
          className="inline-flex items-center justify-center rounded-xl bg-[#133A2C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap shrink-0"
        >
          Daftarkan Kelompok Baru
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="mb-8 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-12">
        <div className="md:col-span-5 relative">
          <label htmlFor="search-pokdakan" className="sr-only">
            Cari nama kelompok, segmen usaha, sertifikasi, atau desa
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="search-pokdakan"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari Pokdakan, komoditas, segmen, desa, atau CPIB/CBIB..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
          />
        </div>
        <div className="md:col-span-4">
          <label htmlFor="dir-kecamatan" className="sr-only">
            Pilih Kecamatan
          </label>
          <select
            id="dir-kecamatan"
            value={selectedKecamatan}
            onChange={(e) => setSelectedKecamatan(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
          >
            <option value="Semua">Semua 17 Kecamatan Purwakarta</option>
            {KECAMATAN_PURWAKARTA.map((kec) => (
              <option key={kec} value={kec}>
                Kec. {kec}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <button
            type="button"
            aria-pressed={onlySaved}
            onClick={() => setOnlySaved((prev) => !prev)}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
              onlySaved
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-white'
            }`}
          >
            <Heart
              className={`h-4 w-4 ${onlySaved ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`}
              aria-hidden="true"
            />
            <span>Tersimpan ({savedPokdakanIds.length})</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      {verifiedPokdakan.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[#133A2C]">Tidak ada kelompok ditemukan</h2>
          <p className="mt-1 text-sm text-slate-500">
            Coba pilih kecamatan lain, matikan filter tersimpan, atau bersihkan kata kunci
            pencarian.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {verifiedPokdakan.map((pk) => {
            const st = statsByPokdakan.get(pk.id) ?? {
              activeCount: 0,
              activeKonsumsiKg: 0,
              activeBenihEkor: 0,
              logKonsumsiKg: 0,
              logBenihEkor: 0,
            };
            const prefersBenih = st.activeBenihEkor > 0 && st.activeKonsumsiKg === 0;
            const waUrl = buildWhatsAppUrl({
              noWa: pk.no_wa,
              namaKelompok: pk.nama_kelompok,
              kecamatan: pk.kecamatan,
              komoditas: 'ikan budidaya',
              estimasiJumlah: prefersBenih ? st.activeBenihEkor : st.activeKonsumsiKg,
              kategoriProduk: prefersBenih ? 'Benih' : 'Konsumsi',
            });
            const isSaved = isPokdakanSaved(pk.id);
            const complete = isProfileComplete(pk);
            const activeUpdate = isPokdakanActivelyUpdating(pk.id, etalaseList);

            return (
              <article
                key={pk.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                {/* Header Photo Banner */}
                <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-[#133A2C] to-[#1e5a44]">
                  {pk.foto_profil_url ? (
                    <img
                      src={pk.foto_profil_url}
                      alt={`Lokasi budidaya ${pk.nama_kelompok}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center text-white/90">
                      <Waves className="h-8 w-8 text-[#4ade80] mb-1.5" aria-hidden="true" />
                      <span className="text-xs font-semibold text-emerald-100">
                        {pk.jenis_kolam} · Kec. {pk.kecamatan}
                      </span>
                    </div>
                  )}
                  <div
                    className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/55 to-transparent"
                    aria-hidden="true"
                  />
                  <span className="absolute bottom-2.5 left-3 font-mono-tabular text-[11px] font-semibold text-white/95">
                    {pk.kode_kelompok} · {pk.jenis_kolam}
                  </span>
                  <button
                    type="button"
                    onClick={() => togglePokdakanBookmark(pk.id)}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? 'Hapus Pokdakan tersimpan' : 'Simpan Pokdakan'}
                    className={`absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-sm backdrop-blur-xs transition-colors ${
                      isSaved
                        ? 'border-rose-200 bg-white text-rose-600'
                        : 'border-white/70 bg-white/90 text-slate-600 hover:text-rose-600'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-lg font-bold text-[#133A2C] leading-snug">
                    {pk.nama_kelompok}
                  </h2>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <CertificationBadge
                      sertifikasi={pk.sertifikasi}
                      nomorSertifikat={pk.nomor_sertifikat}
                      showNumber
                    />
                    {complete && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                        <Award className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                        <span>Profil Lengkap 100%</span>
                      </span>
                    )}
                    {activeUpdate && (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                        <span>Aktif Update</span>
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                    <span>
                      Desa {pk.desa}, Kec. {pk.kecamatan}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Pengelola: <span className="font-medium text-slate-700">{pk.nama_ketua}</span>
                    {pk.segmen_usaha && pk.segmen_usaha.length > 0
                      ? ` · ${pk.segmen_usaha.join(', ')}`
                      : ''}
                  </p>
                  {pk.kapasitas_produksi && (
                    <p className="mt-1 text-xs text-slate-500">
                      Kapasitas:{' '}
                      <span className="font-medium text-slate-700">{pk.kapasitas_produksi}</span>
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3.5">
                    <div>
                      <p className="text-xs text-slate-500">Stok Aktif ({st.activeCount})</p>
                      <p className="text-sm font-bold text-[#133A2C] font-mono-tabular">
                        {st.activeKonsumsiKg > 0 ? formatWeightKg(st.activeKonsumsiKg) : null}
                        {st.activeKonsumsiKg > 0 && st.activeBenihEkor > 0 ? ' + ' : null}
                        {st.activeBenihEkor > 0 ? formatCountEkor(st.activeBenihEkor) : null}
                        {st.activeKonsumsiKg === 0 && st.activeBenihEkor === 0 ? '0 Kg' : null}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Realisasi &amp; Kunjungan</p>
                      <p className="text-sm font-bold text-slate-800 font-mono-tabular">
                        {st.logKonsumsiKg > 0 ? formatWeightKg(st.logKonsumsiKg) : null}
                        {st.logKonsumsiKg > 0 && st.logBenihEkor > 0 ? ' + ' : null}
                        {st.logBenihEkor > 0 ? formatCountEkor(st.logBenihEkor) : null}
                        {st.logKonsumsiKg === 0 && st.logBenihEkor === 0 ? '0 Kg' : null}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-400 font-mono-tabular">
                        <Eye className="h-3 w-3" aria-hidden="true" />
                        <span>{pk.jumlah_dilihat ?? 0} dilihat</span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto flex items-center gap-2.5 pt-4">
                    <Link
                      to={`/pokdakan/${pk.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap"
                    >
                      <span>Lihat Profil</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#133A2C] px-3 py-2.5 text-xs font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                      <span>Hubungi WA</span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
