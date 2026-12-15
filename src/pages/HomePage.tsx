import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, Heart, MapPin, Search, ShieldCheck, X } from 'lucide-react';
import { BentoMetricsGrid } from '../components/BentoMetricsGrid';
import { FishSpeciesIcon } from '../components/FishSpeciesIcons';
import { PetaSebaran } from '../components/PetaSebaran';
import { ProductCard } from '../components/ProductCard';
import { useBookmarks } from '../hooks/useBookmarks';
import { useMinaKarta } from '../context/MinaKartaContext';
import {
  computeBentoMetrics,
  computeTopDistrictStocks,
  getPublicEtalaseListings,
} from '../lib/aquaculture';
import { CATEGORY_PILLS, GENERATED_IMAGES, KECAMATAN_PURWAKARTA } from '../lib/constants';
import type {
  EtalaseFilter,
  KategoriProdukEnum,
  KomoditasEnum,
  SortOption,
} from '../types/database';

const KATEGORI_SEGMENT_OPTIONS: ReadonlyArray<{
  value: 'Semua' | KategoriProdukEnum;
  label: string;
}> = [
  { value: 'Semua', label: 'Semua Produk' },
  { value: 'Konsumsi', label: 'Ikan Konsumsi' },
  { value: 'Benih', label: 'Benih Ikan' },
];

export function HomePage() {
  const { pokdakanList, etalaseList, logsList, loading, error } = useMinaKarta();
  const { savedEtalaseIds } = useBookmarks();

  const [onlySaved, setOnlySaved] = useState(false);
  const [filter, setFilter] = useState<EtalaseFilter>({
    search: '',
    kategoriProduk: 'Semua',
    komoditas: 'Semua',
    kecamatan: 'Semua',
    status: 'SEMUA_AKTIF',
    hanyaTersertifikasi: false,
    sort: 'terbaru',
  });

  const metrics = useMemo(
    () => computeBentoMetrics(pokdakanList, etalaseList, logsList),
    [pokdakanList, etalaseList, logsList]
  );

  const topDistricts = useMemo(
    () => computeTopDistrictStocks(pokdakanList, etalaseList, 5),
    [pokdakanList, etalaseList]
  );

  const filteredListings = useMemo(() => {
    const base = getPublicEtalaseListings(etalaseList, pokdakanList, filter);
    if (!onlySaved) return base;
    return base.filter((item) => savedEtalaseIds.includes(item.id));
  }, [etalaseList, pokdakanList, filter, onlySaved, savedEtalaseIds]);

  const hasActiveFilter =
    onlySaved ||
    filter.search.trim() !== '' ||
    filter.kategoriProduk !== 'Semua' ||
    filter.komoditas !== 'Semua' ||
    filter.kecamatan !== 'Semua' ||
    filter.status !== 'SEMUA_AKTIF' ||
    filter.hanyaTersertifikasi;

  const resetFilters = () => {
    setOnlySaved(false);
    setFilter({
      search: '',
      kategoriProduk: 'Semua',
      komoditas: 'Semua',
      kecamatan: 'Semua',
      status: 'SEMUA_AKTIF',
      hanyaTersertifikasi: false,
      sort: 'terbaru',
    });
  };

  const scrollToEtalase = () => {
    document
      .getElementById('etalase-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCategoryPillClick = (category: KomoditasEnum | 'Semua') => {
    setFilter((prev) => ({ ...prev, komoditas: category }));
    scrollToEtalase();
  };

  const handleDistrictBarClick = (kecamatan: string) => {
    setFilter((prev) => ({ ...prev, kecamatan }));
    scrollToEtalase();
  };

  return (
    <div className="pb-6">
      {/* Hero Banner */}
      <section className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#133A2C] text-white shadow-sm">
          <img
            src={GENERATED_IMAGES.heroJatiluhur}
            alt="Keramba Jaring Apung pembudidaya ikan di Danau Jatiluhur Purwakarta"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#133A2C]/92 via-[#133A2C]/80 to-[#133A2C]/70 md:bg-gradient-to-r md:from-[#133A2C]/95 md:via-[#133A2C]/82 md:to-[#133A2C]/35"
            aria-hidden="true"
          />

          <div className="relative z-10 px-6 py-12 sm:px-12 sm:py-16 lg:py-20 max-w-3xl">
            <p className="inline-block text-xs sm:text-sm font-semibold text-[#4ade80] tracking-wide">
              Langsung dari Kolam &amp; KJA Pembudidaya Purwakarta
            </p>
            <h1 className="mt-3 text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-white text-balance">
              Temukan Stok Ikan Konsumsi &amp; Benih Unggul dari Pembudidaya
            </h1>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-200 max-w-2xl">
              Etalase &amp; Jejaring Stok Panen Pembudidaya Ikan Kabupaten Purwakarta. Akses jadwal
              panen ikan konsumsi, ketersediaan benih sehat, dan kontak WhatsApp kelompok secara
              mandiri dan transparan.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={scrollToEtalase}
                className="inline-flex items-center gap-2 rounded-xl bg-[#22C55E] px-5 py-3 text-sm font-bold text-[#052e16] transition-colors hover:bg-[#1eb054] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Lihat Stok Siap Panen</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link
                to="/login?tab=register"
                className="inline-flex items-center justify-center rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Gabung Jejaring MinaKarta
              </Link>
            </div>
          </div>
        </div>

        {/* Floating Category Filter Bar (Triggers commodity filter + smooth scroll to #etalase-section) */}
        <div className="relative z-20 -mt-6 mx-auto max-w-5xl">
          <div
            role="region"
            aria-label="Filter Kategori Komoditas Ikan"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
          >
            {CATEGORY_PILLS.map((category) => {
              const isActive = filter.komoditas === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryPillClick(category)}
                  aria-pressed={isActive}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A2C] ${
                    isActive
                      ? 'bg-[#133A2C] text-white'
                      : 'text-slate-600 hover:bg-[#E8F3E8]/70 hover:text-[#133A2C]'
                  }`}
                >
                  <FishSpeciesIcon
                    kind={category}
                    className={`h-5 w-5 shrink-0 ${isActive ? 'text-[#22C55E]' : 'text-[#133A2C]/70'}`}
                  />
                  <span>{category}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bento Grid Real-Time Overview + Top 5 Districts */}
      <BentoMetricsGrid
        metrics={metrics}
        topDistricts={topDistricts}
        onSelectDistrict={handleDistrictBarClick}
      />

      {/* Etalase Panen Interaktif */}
      <section
        id="etalase-section"
        aria-labelledby="etalase-heading"
        className="scroll-mt-20 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-5">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#133A2C]">
              Pasar Jejaring Pembudidaya
            </p>
            <h2
              id="etalase-heading"
              className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#133A2C]"
            >
              Etalase Stok &amp; Jadwal Panen
            </h2>
          </div>
          <p className="text-sm text-slate-500 tabular-nums">
            Menampilkan <strong className="text-[#133A2C]">{filteredListings.length}</strong>{' '}
            penawaran aktif dari kelompok terverifikasi
          </p>
        </div>

        {/* Prominent Active Filter Indicator Banner */}
        {hasActiveFilter && (
          <div
            role="status"
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-[#E8F3E8] px-4 py-3 text-sm text-[#133A2C]"
          >
            <div className="flex flex-wrap items-center gap-2 font-semibold">
              {filter.komoditas !== 'Semua' ? (
                <span>
                  Menampilkan komoditas:{' '}
                  <strong className="font-extrabold">Ikan {filter.komoditas}</strong>
                </span>
              ) : onlySaved ? (
                <span>
                  Menampilkan <strong className="font-extrabold">Stok Tersimpan Anda</strong>
                </span>
              ) : (
                <span>
                  Filter aktif:{' '}
                  <strong>
                    {filter.kategoriProduk === 'Semua'
                      ? 'Semua Produk'
                      : filter.kategoriProduk === 'Konsumsi'
                        ? 'Ikan Konsumsi'
                        : 'Benih Ikan'}
                  </strong>
                </span>
              )}
              {filter.kecamatan !== 'Semua' && <span>· Kec. {filter.kecamatan}</span>}
              {filter.hanyaTersertifikasi && <span>· CPIB/CBIB</span>}
              {filter.search && <span>· &ldquo;{filter.search}&rdquo;</span>}
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#133A2C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tampilkan Semua</span>
            </button>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="mb-8 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          {/* Segmented Product Category + CPIB/CBIB + Saved Filter */}
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Filter Kategori Produk"
              className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#F8FAFC] p-1 border border-slate-200 self-start"
            >
              {KATEGORI_SEGMENT_OPTIONS.map((option) => {
                const active = filter.kategoriProduk === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setFilter((prev) => ({ ...prev, kategoriProduk: option.value }))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#133A2C] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white hover:text-[#133A2C]'
                    }`}
                  >
                    {option.value === 'Benih' && (
                      <FishSpeciesIcon
                        kind="Benih"
                        className={`h-4 w-4 ${active ? 'text-[#22C55E]' : 'text-sky-600'}`}
                      />
                    )}
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                aria-pressed={onlySaved}
                onClick={() => setOnlySaved((prev) => !prev)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  onlySaved
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-white'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${onlySaved ? 'fill-rose-500 text-rose-500' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span>Stok Tersimpan ({savedEtalaseIds.length})</span>
              </button>

              <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:border-sky-300 hover:bg-sky-50/60">
                <input
                  type="checkbox"
                  checked={filter.hanyaTersertifikasi}
                  onChange={(e) =>
                    setFilter((prev) => ({ ...prev, hanyaTersertifikasi: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#133A2C] focus:ring-[#133A2C]"
                />
                <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
                <span>Hanya Tersertifikasi CPIB / CBIB</span>
              </label>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-5">
              <label htmlFor="search-etalase" className="sr-only">
                Cari jenis ikan, nama kelompok, atau desa
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="search-etalase"
                  type="search"
                  value={filter.search}
                  onChange={(e) => setFilter((prev) => ({ ...prev, search: e.target.value }))}
                  placeholder="Cari ikan, benih, kelompok Pokdakan, atau desa..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#133A2C] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label htmlFor="filter-kecamatan" className="sr-only">
                Filter Kecamatan Purwakarta
              </label>
              <select
                id="filter-kecamatan"
                value={filter.kecamatan}
                onChange={(e) => setFilter((prev) => ({ ...prev, kecamatan: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
              >
                <option value="Semua">Semua Kecamatan (17)</option>
                {KECAMATAN_PURWAKARTA.map((kec) => (
                  <option key={kec} value={kec}>
                    Kec. {kec}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="filter-status" className="sr-only">
                Filter Status Ketersediaan
              </label>
              <select
                id="filter-status"
                value={filter.status}
                onChange={(e) =>
                  setFilter((prev) => ({
                    ...prev,
                    status: e.target.value as EtalaseFilter['status'],
                  }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
              >
                <option value="SEMUA_AKTIF">Semua Aktif</option>
                <option value="SIAP_PANEN">Siap Panen</option>
                <option value="ESTIMASI_PANEN">Estimasi Panen</option>
                <option value="MASA_PEMELIHARAAN">Masa Pemeliharaan</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="sort-etalase" className="sr-only">
                Urutkan Etalase
              </label>
              <select
                id="sort-etalase"
                value={filter.sort}
                onChange={(e) =>
                  setFilter((prev) => ({ ...prev, sort: e.target.value as SortOption }))
                }
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
              >
                <option value="terbaru">Update Terbaru</option>
                <option value="tonase_terbesar">Jumlah Stok Terbesar</option>
                <option value="panen_terdekat">Panen Terdekat</option>
              </select>
            </div>
          </div>
        </div>

        {/* Loading / Error / Grid / Empty States */}
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[420px] animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="aspect-[4/3] w-full rounded-xl bg-slate-100" />
                <div className="mt-4 h-4 w-2/3 rounded bg-slate-100" />
                <div className="mt-3 h-3 w-1/2 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
            {error}
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center">
            <FishSpeciesIcon kind="Semua" className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-lg font-bold text-[#133A2C]">
              {hasActiveFilter
                ? 'Belum ada stok yang sesuai filter ini'
                : 'Belum ada stok aktif yang dilaporkan'}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
              {hasActiveFilter
                ? 'Coba ubah pilihan kategori produk, jenis ikan, kecamatan, atau status tersimpan untuk melihat penawaran panen lainnya di Purwakarta.'
                : 'Kelompok pembudidaya terverifikasi di Kabupaten Purwakarta dapat mendaftar dan memperbarui stok panen maupun benih secara mandiri.'}
            </p>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex items-center rounded-xl bg-[#133A2C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b]"
              >
                Tampilkan Semua Stok
              </button>
            ) : (
              <Link
                to="/login?tab=register"
                className="mt-5 inline-flex items-center rounded-xl bg-[#133A2C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4e3b]"
              >
                Daftarkan Kelompok Pembudidaya
              </Link>
            )}
          </div>
        ) : (
          <div data-testid="etalase-grid" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredListings.map((item) => (
              <ProductCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Cuplikan Peta Sebaran + Tombol Buka Peta Layar Penuh */}
      <section
        id="peta-sebaran"
        aria-labelledby="peta-heading"
        className="mx-auto max-w-7xl px-4 pt-10 pb-4 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-[#133A2C]">
              Peta Interaktif Kabupaten Purwakarta
            </p>
            <h2
              id="peta-heading"
              className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#133A2C]"
            >
              Sebaran Titik Lokasi Pembudidaya
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/pokdakan"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#133A2C] hover:underline whitespace-nowrap"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>Direktori Pokdakan</span>
            </Link>
            <Link
              to="/peta"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#133A2C] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
            >
              <span>Buka Peta Layar Penuh</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <PetaSebaran pokdakanList={pokdakanList} etalaseList={etalaseList} />
      </section>
    </div>
  );
}
