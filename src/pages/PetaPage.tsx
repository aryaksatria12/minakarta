import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MapPin, RotateCcw } from 'lucide-react';
import { PetaSebaran } from '../components/PetaSebaran';
import { useMinaKarta } from '../context/MinaKartaContext';
import {
  CATEGORY_PILLS,
  KECAMATAN_PURWAKARTA,
  SEGMEN_USAHA_OPTIONS,
} from '../lib/constants';
import type { KomoditasEnum } from '../types/database';

export function PetaPage() {
  const { pokdakanList, etalaseList } = useMinaKarta();
  const [kecamatan, setKecamatan] = useState('Semua');
  const [komoditas, setKomoditas] = useState<'Semua' | KomoditasEnum>('Semua');
  const [segmenUsaha, setSegmenUsaha] = useState('Semua');

  const hasFilter = kecamatan !== 'Semua' || komoditas !== 'Semua' || segmenUsaha !== 'Semua';

  const resetAll = () => {
    setKecamatan('Semua');
    setKomoditas('Semua');
    setSegmenUsaha('Semua');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#133A2C] hover:underline mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Etalase Utama</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#133A2C]">
            Peta Sebaran Pembudidaya Kabupaten Purwakarta
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Pantau titik lokasi kolam darat, KJA Jatiluhur/Cirata, dan sebaran stok komoditas
            per kecamatan dalam mode Satelit Hybrid.
          </p>
        </div>

        <Link
          to="/pokdakan"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto"
        >
          <MapPin className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
          <span>Lihat Direktori Pokdakan</span>
        </Link>
      </div>

      {/* Top Interactive Filter Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-12 items-end">
          <div className="md:col-span-4">
            <label
              htmlFor="peta-filter-kecamatan"
              className="block text-xs font-semibold text-slate-600 mb-1"
            >
              Kecamatan Purwakarta
            </label>
            <select
              id="peta-filter-kecamatan"
              value={kecamatan}
              onChange={(e) => setKecamatan(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
            >
              <option value="Semua">Semua 17 Kecamatan</option>
              {KECAMATAN_PURWAKARTA.map((kec) => (
                <option key={kec} value={kec}>
                  Kec. {kec}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="peta-filter-komoditas"
              className="block text-xs font-semibold text-slate-600 mb-1"
            >
              Komoditas Ikan
            </label>
            <select
              id="peta-filter-komoditas"
              value={komoditas}
              onChange={(e) => setKomoditas(e.target.value as 'Semua' | KomoditasEnum)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
            >
              {CATEGORY_PILLS.map((kom) => (
                <option key={kom} value={kom}>
                  {kom === 'Semua' ? 'Semua Komoditas' : kom}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="peta-filter-segmen"
              className="block text-xs font-semibold text-slate-600 mb-1"
            >
              Segmen Usaha
            </label>
            <select
              id="peta-filter-segmen"
              value={segmenUsaha}
              onChange={(e) => setSegmenUsaha(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-slate-800 focus:border-[#133A2C] focus:bg-white focus:outline-none"
            >
              <option value="Semua">Semua Segmen Usaha</option>
              {SEGMEN_USAHA_OPTIONS.map((seg) => (
                <option key={seg} value={seg}>
                  {seg}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-1 flex justify-end">
            <button
              type="button"
              disabled={!hasFilter}
              onClick={resetAll}
              title="Reset filter peta"
              aria-label="Reset filter peta"
              className="inline-flex h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-45"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="md:hidden">Reset</span>
            </button>
          </div>
        </div>
      </div>

      {/* Full-Viewport Satellite Map */}
      <div className="min-h-[80vh] flex flex-col">
        <PetaSebaran
          pokdakanList={pokdakanList}
          etalaseList={etalaseList}
          heightClass="min-h-[75vh] h-[76vh]"
          zoom={11}
          showCommodityFilter={false}
          externalKecamatan={kecamatan}
          externalKomoditas={komoditas}
          externalSegmenUsaha={segmenUsaha}
        />
      </div>
    </div>
  );
}
