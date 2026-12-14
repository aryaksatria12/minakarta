import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Download, Shield } from 'lucide-react';
import { CertificationBadge } from '../components/CertificationBadge';
import { useMinaKarta } from '../context/MinaKartaContext';
import { formatCountEkor, formatWeightKg } from '../lib/aquaculture';
import { exportHarvestLogsCsv } from '../lib/dataService';

export function AdminPage() {
  const { session, pokdakanList, etalaseList, logsList, setPokdakanVerification } =
    useMinaKarta();

  const nonAdminGroups = useMemo(
    () => pokdakanList.filter((p) => !p.is_admin),
    [pokdakanList]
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
          Halaman verifikasi Pokdakan hanya tersedia bagi akun dengan status administrator jejaring
          MinaKarta.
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#133A2C]">Panel Kurasi Jejaring</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-[#133A2C]">
            Moderasi &amp; Verifikasi Pokdakan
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
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap"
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

      {/* Verification Table */}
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
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
