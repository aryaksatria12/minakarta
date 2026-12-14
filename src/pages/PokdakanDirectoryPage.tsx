import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, MessageCircle, Search, Users } from 'lucide-react';
import { CertificationBadge } from '../components/CertificationBadge';
import { useMinaKarta } from '../context/MinaKartaContext';
import { buildWhatsAppUrl, formatCountEkor, formatWeightKg } from '../lib/aquaculture';
import { KECAMATAN_PURWAKARTA } from '../lib/constants';

export function PokdakanDirectoryPage() {
  const { pokdakanList, etalaseList, logsList } = useMinaKarta();
  const [search, setSearch] = useState('');
  const [selectedKecamatan, setSelectedKecamatan] = useState('Semua');

  const verifiedPokdakan = useMemo(() => {
    const query = search.trim().toLowerCase();
    return pokdakanList
      .filter((p) => p.is_verified && !p.is_admin)
      .filter((p) => {
        if (selectedKecamatan !== 'Semua' && p.kecamatan !== selectedKecamatan) {
          return false;
        }
        if (query) {
          const text =
            `${p.nama_kelompok} ${p.nama_ketua} ${p.desa} ${p.kecamatan} ${p.jenis_kolam} ${p.kode_kelompok} ${p.sertifikasi ?? ''}`.toLowerCase();
          return text.includes(query);
        }
        return true;
      });
  }, [pokdakanList, search, selectedKecamatan]);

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
            Temukan profil kelompok pembudidaya dan unit pembenihan di Kabupaten Purwakarta, status
            sertifikasi CPIB/CBIB, jenis wadah kolam, serta portofolio panen mandiri.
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
        <div className="md:col-span-7 relative">
          <label htmlFor="search-pokdakan" className="sr-only">
            Cari nama kelompok, sertifikasi, atau desa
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
            placeholder="Cari nama Pokdakan, ketua, desa, jenis kolam, atau CPIB/CBIB..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
          />
        </div>
        <div className="md:col-span-5">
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
      </div>

      {/* Grid */}
      {verifiedPokdakan.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[#133A2C]">
            Tidak ada kelompok ditemukan
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Coba pilih kecamatan lain atau bersihkan kata kunci pencarian.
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
              komoditas: prefersBenih ? 'ikan budidaya' : 'ikan budidaya',
              estimasiJumlah: prefersBenih ? st.activeBenihEkor : st.activeKonsumsiKg,
              kategoriProduk: prefersBenih ? 'Benih' : 'Konsumsi',
            });

            return (
              <article
                key={pk.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <p className="text-xs font-mono-tabular text-slate-500">
                  {pk.kode_kelompok} · {pk.jenis_kolam}
                </p>
                <h2 className="mt-1.5 text-lg font-bold text-[#133A2C]">{pk.nama_kelompok}</h2>
                <div className="mt-1.5">
                  <CertificationBadge
                    sertifikasi={pk.sertifikasi}
                    nomorSertifikat={pk.nomor_sertifikat}
                    showNumber
                  />
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span>
                    Desa {pk.desa}, Kec. {pk.kecamatan}
                  </span>
                </p>
                <p className="mt-1.5 text-xs text-slate-500">
                  Pengelola/Ketua: <span className="font-medium text-slate-700">{pk.nama_ketua}</span>
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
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
                    <p className="text-xs text-slate-500">Realisasi Panen</p>
                    <p className="text-sm font-bold text-slate-800 font-mono-tabular">
                      {st.logKonsumsiKg > 0 ? formatWeightKg(st.logKonsumsiKg) : null}
                      {st.logKonsumsiKg > 0 && st.logBenihEkor > 0 ? ' + ' : null}
                      {st.logBenihEkor > 0 ? formatCountEkor(st.logBenihEkor) : null}
                      {st.logKonsumsiKg === 0 && st.logBenihEkor === 0 ? '0 Kg' : null}
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex items-center gap-2.5 pt-5">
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
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
