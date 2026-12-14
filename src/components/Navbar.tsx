import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useMinaKarta } from '../context/MinaKartaContext';

export function Navbar() {
  const { session, logout } = useMinaKarta();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handlePetaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      document.getElementById('peta-sebaran')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A2C] rounded-lg"
          aria-label="MinaKarta Beranda"
        >
          <BrandLogo />
        </Link>

        {/* Zone 2: Clean Single-Line Text Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          <Link
            to="/"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#133A2C] hover:underline underline-offset-4 ${
              location.pathname === '/' ? 'text-[#133A2C] font-semibold' : ''
            }`}
          >
            Etalase Panen
          </Link>
          <Link
            to="/pokdakan"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#133A2C] hover:underline underline-offset-4 ${
              location.pathname.startsWith('/pokdakan') ? 'text-[#133A2C] font-semibold' : ''
            }`}
          >
            Direktori Pokdakan
          </Link>
          <a
            href="/#peta-sebaran"
            onClick={handlePetaClick}
            className="whitespace-nowrap shrink-0 transition-colors hover:text-[#133A2C] hover:underline underline-offset-4"
          >
            Peta Sebaran
          </a>
          {session && (
            <Link
              to="/dashboard"
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#133A2C] hover:underline underline-offset-4 ${
                location.pathname === '/dashboard' ? 'text-[#133A2C] font-semibold' : ''
              }`}
            >
              Dasbor Saya
            </Link>
          )}
          {session?.isAdmin && (
            <Link
              to="/admin"
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#133A2C] hover:underline underline-offset-4 ${
                location.pathname === '/admin' ? 'text-[#133A2C] font-semibold' : ''
              }`}
            >
              Panel Admin
            </Link>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {!session ? (
            <Link
              to="/login"
              className="hidden md:inline-flex items-center justify-center rounded-xl bg-[#133A2C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1b4f3c] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A2C] focus-visible:ring-offset-2"
            >
              Masuk Pembudidaya
            </Link>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              className="hidden md:inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#133A2C] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A2C]"
            >
              Keluar
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 md:hidden hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A2C]"
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#133A2C]"
            >
              Etalase Panen
            </Link>
            <Link
              to="/pokdakan"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#133A2C]"
            >
              Direktori Pokdakan
            </Link>
            <a
              href="/#peta-sebaran"
              onClick={handlePetaClick}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#133A2C]"
            >
              Peta Sebaran
            </a>
            {session && (
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#133A2C]"
              >
                Dasbor Saya
              </Link>
            )}
            {session?.isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#133A2C]"
              >
                Panel Admin
              </Link>
            )}
            <div className="pt-2 border-t border-slate-100">
              {!session ? (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center rounded-xl bg-[#133A2C] px-4 py-3 text-sm font-semibold text-white"
                >
                  Masuk / Daftar Pembudidaya
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700"
                >
                  Keluar
                </button>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
