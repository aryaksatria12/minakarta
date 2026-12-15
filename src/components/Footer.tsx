import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-[#133A2C] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-6 space-y-3">
            <BrandLogo inverted size="lg" />
            <p className="text-sm font-medium text-[#E8F3E8]">
              Etalase &amp; Jejaring Stok Panen Pembudidaya Ikan Kabupaten Purwakarta
            </p>
            <p className="max-w-xl text-xs leading-relaxed text-slate-300/90">
              Informasi ketersediaan stok, estimasi panen, dan harga pada portal MinaKarta
              diperbarui secara mandiri oleh masing-masing kelompok/pembudidaya di Kabupaten
              Purwakarta sebagai sarana promosi dan jejaring pasar (bukan rilis statistik resmi
              instansi).
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-semibold text-white">Navigasi Portal</h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Etalase Panen
                </Link>
              </li>
              <li>
                <Link to="/pokdakan" className="hover:text-white transition-colors">
                  Direktori Pokdakan
                </Link>
              </li>
              <li>
                <Link to="/peta" className="hover:text-white transition-colors">
                  Peta Sebaran
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Gabung Jejaring MinaKarta
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-sm font-semibold text-white">Cakupan Wilayah</h3>
            <p className="text-sm leading-relaxed text-slate-300">
              Melayani kelompok pembudidaya ikan di 17 kecamatan se-Kabupaten Purwakarta, mulai
              dari kawasan KJA Jatiluhur, Cirata, hingga kolam air tawar daratan.
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-300/80">
          <p>© {new Date().getFullYear()} MinaKarta — Jejaring Pembudidaya Purwakarta.</p>
          <p>Data diperbarui secara partisipatif oleh anggota kelompok pembudidaya.</p>
        </div>
      </div>
    </footer>
  );
}
