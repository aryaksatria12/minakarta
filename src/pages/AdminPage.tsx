import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Columns3,
  Database,
  Download,
  ExternalLink,
  MessageCircle,
  Pencil,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { AdminEditPokdakanModal } from '../components/AdminEditPokdakanModal';
import { CertificationBadge } from '../components/CertificationBadge';
import { useMinaKarta } from '../context/MinaKartaContext';
import {
  ADMIN_POKDADAN_COLUMNS,
  type AdminPokdakanColumnKey,
  type AdminPokdakanFilter,
  buildFilteredPokdakanCsvRows,
  DEFAULT_VISIBLE_ADMIN_COLUMNS,
  filterAdminPokdakanList,
  formatAdminCsvFilename,
} from '../lib/adminPokdakan';
import {
  calculateProfileCompleteness,
  formatCountEkor,
  formatWeightKg,
  normalizeWhatsAppNumber,
  parseFiniteCoordinate,
} from '../lib/aquaculture';
import { KECAMATAN_PURWAKARTA, SEGMEN_USAHA_OPTIONS } from '../lib/constants';
import { exportFilteredPokdakanCsv, exportHarvestLogsCsv } from '../lib/dataService';
import type { Pokdakan } from '../types/database';

const DEFAULT_FILTER: AdminPokdakanFilter = {
  search: '',
  kecamatan: 'Semua',
  segmenUsaha: 'Semua',
  sertifikasi: 'Semua',
  statusAkun: 'Semua',
};

export function AdminPage() {
  const {
    session,
    pokdakanList,
    etalaseList,
    logsList,
    setPokdakanVerification,
    savePokdakanProfile,
  } = useMinaKarta();

  const [adminTab, setAdminTab] = useState<'verifikasi' | 'database'>('verifikasi');
  const [filter, setFilter] = useState<AdminPokdakanFilter>(DEFAULT_FILTER);
  const [visibleColumns, setVisibleColumns] = useState<Record<AdminPokdakanColumnKey, boolean>>(
    DEFAULT_VISIBLE_ADMIN_COLUMNS
  );
  const [showColumnMenu, setShowColumnMenu] = useState(false);
  const [editingPokdakan, setEditingPokdakan] = useState<Pokdakan | null>(null);

  const nonAdminGroups = useMemo(
    () => pokdakanList.filter((p) => !p.is_admin),
    [pokdakanList]
  );

  const filteredDatabaseGroups = useMemo(
    () => filterAdminPokdakanList(pokdakanList, filter),
    [pokdakanList, filter]
  );

  const pokdakanMap = useMemo(
    () => new Map(pokdakanList.map((p) => [p.id, p])),
    [pokdakanList]
  );

  if (!session?.isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Shield className="mx-auto h-10 w-10 text-slate-300" aria-hidden="true" />
        <h1 className="mt-3 text-2xl font-bold text-[#133A2C]">Akses Khusus Pengurus Admin</h1>
        <p className="mt-2 text-sm text-slate-600">
          Halaman verifikasi dan basis data Pokdakan hanya tersedia bagi akun dengan status
          administrator jejaring MinaKarta.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-flex items-center rounded-xl bg-[#133A2C] px-5 py-3 text-sm font-semibold text-white"
        >
          Masuk sebagai Admin
        </Link>
      </div>
    );
  }

  const verifiedCount = nonAdminGroups.filter((p) => p.is_verified).length;
  const pendingCount = nonAdminGroups.length - verifiedCount;
  const totalKonsumsiKg = logsList
    .filter((l) => (l.kategori_produk ?? 'Konsumsi') === 'Konsumsi')
    .reduce((acc, l) => acc + l.berat_terjual_kg, 0);
  const totalBenihEkor = logsList
    .filter((l) => l.kategori_produk === 'Benih')
    .reduce((acc, l) => acc + l.berat_terjual_kg, 0);

  const activeColumnCount = Object.values(visibleColumns).filter(Boolean).length;
  const hasActiveDatabaseFilter =
    Boolean(filter.search.trim()) ||
    filter.kecamatan !== 'Semua' ||
    filter.segmenUsaha !== 'Semua' ||
    filter.sertifikasi !== 'Semua' ||
    filter.statusAkun !== 'Semua';

  const handleToggleColumn = (key: AdminPokdakanColumnKey) => {
    setVisibleColumns((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleExportSelectedCsv = () => {
    if (filteredDatabaseGroups.length === 0 || activeColumnCount === 0) return;
    const rows = buildFilteredPokdakanCsvRows(filteredDatabaseGroups, visibleColumns);
    exportFilteredPokdakanCsv(rows, formatAdminCsvFilename());
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#133A2C]">Panel Kurasi Jejaring</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#133A2C]">
            Moderasi &amp; Basis Data Pembudidaya
          </h1>
        </div>
        <button
          type="button"
          onClick={() =>
            exportHarvestLogsCsv(
              logsList,
              pokdakanMap,
              'rekap-panen-jejaring-minakarta-purwakarta.csv'
            )
          }
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Ekspor Semua Realisasi (CSV)</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Kelompok Terverifikasi</p>
          <p className="mt-1 text-2xl font-extrabold text-[#133A2C] font-mono-tabular">
            {verifiedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Menunggu Verifikasi</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600 font-mono-tabular">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Realisasi Tercatat (Konsumsi · Benih)</p>
          <p className="mt-1 text-lg font-extrabold text-slate-900 font-mono-tabular">
            {formatWeightKg(totalKonsumsiKg)} · {formatCountEkor(totalBenihEkor)}
          </p>
        </div>
      </div>

      {/* Admin Mode Tabs */}
      <div
        role="tablist"
        aria-label="Menu Panel Admin"
        className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-2xl border border-slate-200 bg-white p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'verifikasi'}
          onClick={() => setAdminTab('verifikasi')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
            adminTab === 'verifikasi'
              ? 'bg-[#133A2C] text-white'
              : 'text-slate-600 hover:bg-slate-50 hover:text-[#133A2C]'
          }`}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>Moderasi &amp; Verifikasi ({nonAdminGroups.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'database'}
          onClick={() => setAdminTab('database')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
            adminTab === 'database'
              ? 'bg-[#133A2C] text-white'
              : 'text-slate-600 hover:bg-slate-50 hover:text-[#133A2C]'
          }`}
        >
          <Database className="h-4 w-4" aria-hidden="true" />
          <span>Data Kelompok &amp; Pembudidaya</span>
        </button>
      </div>

      {/* TAB 1: Moderasi & Verifikasi */}
      {adminTab === 'verifikasi' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Nama Pokdakan &amp; Sertifikasi</th>
                  <th className="px-4 py-3">Kecamatan / Desa</th>
                  <th className="px-4 py-3">Wadah</th>
                  <th className="px-4 py-3 text-right">Stok Aktif</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {nonAdminGroups.map((pk) => {
                  const activeCount = etalaseList.filter(
                    (e) => e.pokdakan_id === pk.id && e.status_panen !== 'TERJUAL'
                  ).length;

                  return (
                    <tr key={pk.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                        {pk.kode_kelompok}
                      </td>
                      <td className="px-4 py-3 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/pokdakan/${pk.id}`}
                            className="font-bold text-[#133A2C] hover:underline"
                          >
                            {pk.nama_kelompok}
                          </Link>
                          <CertificationBadge
                            sertifikasi={pk.sertifikasi}
                            nomorSertifikat={pk.nomor_sertifikat}
                          />
                        </div>
                        <p className="text-xs text-slate-500">
                          {pk.nama_ketua} · {pk.no_wa}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        Kec. {pk.kecamatan}
                        <p className="text-xs text-slate-500">Desa {pk.desa}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{pk.jenis_kolam}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-slate-800">
                        {activeCount}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {pk.is_verified ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#133A2C]">
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                            Terverifikasi
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                            <Clock className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                            Menunggu Verifikasi
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingPokdakan(pk)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          {pk.is_verified ? (
                            <button
                              type="button"
                              onClick={() => setPokdakanVerification(pk.id, false)}
                              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Cabut Verifikasi
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setPokdakanVerification(pk.id, true)}
                              className="rounded-lg bg-[#133A2C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1a4e3b]"
                            >
                              Verifikasi Pokdakan
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Data Kelompok & Pembudidaya (Filter + Dynamic Columns + Edit + Export Filtered CSV) */}
      {adminTab === 'database' && (
        <div className="space-y-4">
          {/* Filter & Search Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="grid gap-3 md:grid-cols-12">
              <div className="md:col-span-4 relative">
                <label htmlFor="admin-db-search" className="sr-only">
                  Cari Nama Kelompok, Ketua, atau Nomor WhatsApp
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="admin-db-search"
                  type="search"
                  value={filter.search}
                  onChange={(e) => setFilter((prev) => ({ ...prev, search: e.target.value }))}
                  placeholder="Cari nama kelompok, ketua, atau no. WA..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="admin-db-kec" className="sr-only">
                  Filter Kecamatan
                </label>
                <select
                  id="admin-db-kec"
                  value={filter.kecamatan}
                  onChange={(e) => setFilter((prev) => ({ ...prev, kecamatan: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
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
                <label htmlFor="admin-db-segmen" className="sr-only">
                  Filter Segmen Usaha
                </label>
                <select
                  id="admin-db-segmen"
                  value={filter.segmenUsaha}
                  onChange={(e) =>
                    setFilter((prev) => ({ ...prev, segmenUsaha: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
                >
                  <option value="Semua">Semua Segmen Usaha</option>
                  {SEGMEN_USAHA_OPTIONS.map((seg) => (
                    <option key={seg} value={seg}>
                      {seg}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="admin-db-sertif" className="sr-only">
                  Filter Sertifikasi
                </label>
                <select
                  id="admin-db-sertif"
                  value={filter.sertifikasi}
                  onChange={(e) =>
                    setFilter((prev) => ({
                      ...prev,
                      sertifikasi: e.target.value as AdminPokdakanFilter['sertifikasi'],
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
                >
                  <option value="Semua">Semua Sertifikasi</option>
                  <option value="Tersertifikasi">Tersertifikasi CPIB/CBIB</option>
                  <option value="Belum Ada">Belum Ada</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label htmlFor="admin-db-status" className="sr-only">
                  Filter Status Akun
                </label>
                <select
                  id="admin-db-status"
                  value={filter.statusAkun}
                  onChange={(e) =>
                    setFilter((prev) => ({
                      ...prev,
                      statusAkun: e.target.value as AdminPokdakanFilter['statusAkun'],
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
                >
                  <option value="Semua">Semua Status Akun</option>
                  <option value="Terverifikasi">Terverifikasi</option>
                  <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                </select>
              </div>
            </div>

            {/* Toolbar: Column Selector Toggle + Reset + Export Selected CSV */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  aria-expanded={showColumnMenu}
                  onClick={() => setShowColumnMenu((prev) => !prev)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    showColumnMenu
                      ? 'border-[#133A2C] bg-[#E8F3E8] text-[#133A2C]'
                      : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-white'
                  }`}
                >
                  <Columns3 className="h-4 w-4 text-[#133A2C]" aria-hidden="true" />
                  <span>
                    Atur Kolom Tabel ({activeColumnCount}/{ADMIN_POKDADAN_COLUMNS.length})
                  </span>
                </button>

                {hasActiveDatabaseFilter && (
                  <button
                    type="button"
                    onClick={() => setFilter(DEFAULT_FILTER)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset Filter</span>
                  </button>
                )}

                <span className="text-xs text-slate-500 font-mono-tabular">
                  Menampilkan <strong>{filteredDatabaseGroups.length}</strong> dari{' '}
                  {nonAdminGroups.length} pembudidaya
                </span>
              </div>

              <button
                type="button"
                onClick={handleExportSelectedCsv}
                disabled={filteredDatabaseGroups.length === 0 || activeColumnCount === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-[#133A2C] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1a4e3b] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                <span>Unduh Data Terpilih (.CSV)</span>
              </button>
            </div>

            {/* Dynamic Column Checkboxes Panel */}
            {showColumnMenu && (
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                <p className="text-xs font-semibold text-slate-700 mb-2.5">
                  Pilih kolom yang ditampilkan di tabel &amp; diikutkan dalam ekspor CSV:
                </p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {ADMIN_POKDADAN_COLUMNS.map((col) => (
                    <label
                      key={col.key}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        visibleColumns[col.key]
                          ? 'border-[#133A2C]/30 bg-white text-[#133A2C]'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns[col.key]}
                        onChange={() => handleToggleColumn(col.key)}
                        className="h-4 w-4 rounded border-slate-300 text-[#133A2C] focus:ring-[#133A2C]"
                      />
                      <span>{col.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Customizable Data Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {activeColumnCount === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Semua kolom sedang disembunyikan. Centang minimal satu kolom pada panel &ldquo;Atur
                Kolom Tabel&rdquo;.
              </div>
            ) : filteredDatabaseGroups.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Tidak ada data Pokdakan/pembudidaya yang cocok dengan filter saat ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-600">
                    <tr>
                      {visibleColumns.identitas && (
                        <th className="px-4 py-3 whitespace-nowrap">Identitas Kelompok</th>
                      )}
                      {visibleColumns.kontak_wa && (
                        <th className="px-4 py-3 whitespace-nowrap">Kontak WA</th>
                      )}
                      {visibleColumns.wilayah && (
                        <th className="px-4 py-3 whitespace-nowrap">Wilayah</th>
                      )}
                      {visibleColumns.titik_gps && (
                        <th className="px-4 py-3 whitespace-nowrap">Titik GPS</th>
                      )}
                      {visibleColumns.segmen_komoditas && (
                        <th className="px-4 py-3 whitespace-nowrap">Segmen &amp; Komoditas</th>
                      )}
                      {visibleColumns.skala_kapasitas && (
                        <th className="px-4 py-3 whitespace-nowrap">Skala &amp; Kapasitas</th>
                      )}
                      {visibleColumns.sertifikasi && (
                        <th className="px-4 py-3 whitespace-nowrap">Sertifikasi</th>
                      )}
                      {visibleColumns.kelengkapan_status && (
                        <th className="px-4 py-3 whitespace-nowrap">Kelengkapan &amp; Status</th>
                      )}
                      <th className="px-4 py-3 text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDatabaseGroups.map((pk) => {
                      const completeness = calculateProfileCompleteness(pk);
                      const cleanWa = normalizeWhatsAppNumber(pk.no_wa);
                      const waLink = cleanWa ? `https://wa.me/${cleanWa}` : null;
                      const lat = parseFiniteCoordinate(pk.latitude);
                      const lng = parseFiniteCoordinate(pk.longitude);
                      const mapsUrl =
                        lat !== null && lng !== null
                          ? `https://www.google.com/maps?q=${lat},${lng}`
                          : null;

                      return (
                        <tr key={pk.id} className="align-top hover:bg-slate-50/70">
                          {visibleColumns.identitas && (
                            <td className="px-4 py-3.5 min-w-[200px]">
                              <Link
                                to={`/pokdakan/${pk.id}`}
                                className="font-bold text-[#133A2C] hover:underline"
                              >
                                {pk.nama_kelompok}
                              </Link>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {pk.tipe_pelaku ?? 'Kelompok'} · Ketua: {pk.nama_ketua}
                              </p>
                              <p className="mt-0.5 font-mono-tabular text-[11px] text-slate-400">
                                {pk.kode_kelompok}
                              </p>
                            </td>
                          )}

                          {visibleColumns.kontak_wa && (
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <p className="font-mono-tabular text-xs font-semibold text-slate-800">
                                {cleanWa || pk.no_wa}
                              </p>
                              {waLink && (
                                <a
                                  href={waLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-1 inline-flex items-center gap-1 rounded-lg bg-[#E8F3E8] px-2 py-1 text-[11px] font-semibold text-[#133A2C] hover:bg-[#d5ebd6]"
                                >
                                  <MessageCircle className="h-3 w-3 text-[#16A34A]" aria-hidden="true" />
                                  <span>Chat WA</span>
                                </a>
                              )}
                            </td>
                          )}

                          {visibleColumns.wilayah && (
                            <td className="px-4 py-3.5 min-w-[180px]">
                              <p className="font-semibold text-slate-800 text-xs">
                                Kec. {pk.kecamatan}
                              </p>
                              <p className="text-xs text-slate-600">Desa {pk.desa}</p>
                              {pk.alamat_lengkap && (
                                <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">
                                  {pk.alamat_lengkap}
                                </p>
                              )}
                            </td>
                          )}

                          {visibleColumns.titik_gps && (
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              {lat !== null && lng !== null && mapsUrl ? (
                                <div className="space-y-1">
                                  <p className="font-mono-tabular text-xs text-slate-700">
                                    {lat.toFixed(5)}, {lng.toFixed(5)}
                                  </p>
                                  <a
                                    href={mapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#133A2C] hover:underline"
                                  >
                                    <span>Buka Google Maps</span>
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">Belum ada titik GPS</span>
                              )}
                            </td>
                          )}

                          {visibleColumns.segmen_komoditas && (
                            <td className="px-4 py-3.5 min-w-[170px] space-y-1">
                              <p className="text-xs font-medium text-slate-800">
                                {pk.segmen_usaha && pk.segmen_usaha.length > 0
                                  ? pk.segmen_usaha.join(', ')
                                  : '-'}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {pk.komoditas_utama && pk.komoditas_utama.length > 0
                                  ? pk.komoditas_utama.join(', ')
                                  : 'Komoditas belum diisi'}
                              </p>
                            </td>
                          )}

                          {visibleColumns.skala_kapasitas && (
                            <td className="px-4 py-3.5 min-w-[170px] space-y-0.5">
                              <p className="text-xs font-medium text-slate-800 font-mono-tabular">
                                {pk.jumlah_wadah ? `${pk.jumlah_wadah} wadah` : '-'}
                                {pk.luas_area_m2
                                  ? ` · ${new Intl.NumberFormat('id-ID').format(pk.luas_area_m2)} m²`
                                  : ''}
                              </p>
                              <p className="text-xs text-slate-600">
                                {pk.kapasitas_produksi || pk.jenis_kolam}
                              </p>
                            </td>
                          )}

                          {visibleColumns.sertifikasi && (
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <CertificationBadge
                                sertifikasi={pk.sertifikasi}
                                nomorSertifikat={pk.nomor_sertifikat}
                                showNumber
                              />
                              {(!pk.sertifikasi || pk.sertifikasi === 'Belum Ada') && (
                                <span className="text-xs text-slate-400">Belum Ada</span>
                              )}
                            </td>
                          )}

                          {visibleColumns.kelengkapan_status && (
                            <td className="px-4 py-3.5 min-w-[170px] space-y-2">
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                                  <span className="text-slate-500">Profil</span>
                                  <span
                                    className={`font-bold ${
                                      completeness.isComplete
                                        ? 'text-[#16A34A]'
                                        : 'text-[#133A2C]'
                                    }`}
                                  >
                                    {completeness.percentage}%
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full bg-[#22C55E]"
                                    style={{ width: `${completeness.percentage}%` }}
                                  />
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setPokdakanVerification(pk.id, !pk.is_verified)}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                  pk.is_verified
                                    ? 'bg-[#E8F3E8] text-[#133A2C] hover:bg-emerald-100'
                                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                }`}
                              >
                                {pk.is_verified ? (
                                  <>
                                    <CheckCircle2
                                      className="h-3 w-3 text-[#16A34A]"
                                      aria-hidden="true"
                                    />
                                    <span>Terverifikasi</span>
                                  </>
                                ) : (
                                  <>
                                    <Clock className="h-3 w-3 text-amber-600" aria-hidden="true" />
                                    <span>Verifikasi</span>
                                  </>
                                )}
                              </button>
                            </td>
                          )}

                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setEditingPokdakan(pk)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#133A2C] hover:bg-[#E8F3E8]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit Data</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Edit Data Pokdakan oleh Admin */}
      <AdminEditPokdakanModal
        pokdakan={editingPokdakan}
        onClose={() => setEditingPokdakan(null)}
        onSaveProfile={savePokdakanProfile}
        onSaveVerification={setPokdakanVerification}
      />
    </div>
  );
}
