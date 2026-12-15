import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Popup } from 'react-leaflet';
import { ExternalLink, MessageCircle, User } from 'lucide-react';
import { CATEGORY_PILLS, PURWAKARTA_CENTER } from '../lib/constants';
import {
  buildWhatsAppUrl,
  filterMapMarkersByCommodity,
  formatHargaPerUnit,
  formatStockQuantity,
  getEffectiveEtalaseContact,
  getEffectiveEtalaseLocation,
  parseFiniteCoordinate,
} from '../lib/aquaculture';
import type { EtalaseProduksi, KomoditasEnum, Pokdakan } from '../types/database';
import { CertificationBadge } from './CertificationBadge';
import { FishSpeciesIcon, type FishIconKind } from './FishSpeciesIcons';
import { GoogleBaseLayers, MapResizer } from './MapBaseLayers';

function getCommoditySvgMarkup(kind: FishIconKind): string {
  switch (kind) {
    case 'Lele':
      return `<svg width="16" height="16" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5C7 9.8 11.8 9 17 9.5C20.5 9.8 23.2 11 24.5 12.5C23.2 14 20.5 15.2 17 15.5C11.8 16 7 15.2 4.5 12.5Z"/><path d="M4.5 12.5L1.5 9.5V15.5L4.5 12.5Z"/><path d="M24 11.5C25.8 10 26.5 8.2 26.2 6.8"/><path d="M24.2 12.6C26 12.8 26.8 14 26.6 15.5"/><circle cx="20.5" cy="11.6" r="1" fill="currentColor"/></svg>`;
    case 'Patin':
      return `<svg width="16" height="16" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5C8 8.8 13.5 8.2 18.5 9C21.5 9.5 23.8 11 25 12.5C23.5 14 21 15.4 18 15.8C13 16.5 8 15.5 5 12.5Z"/><path d="M5 12.5L1.5 8L3 12.5L1.5 17L5 12.5Z"/><path d="M13.5 8.7L15 4.2L17.5 8.8"/><circle cx="21" cy="11.6" r="1" fill="currentColor"/></svg>`;
    case 'Gurame':
      return `<svg width="16" height="16" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11.5C7 6.2 12.5 4.5 17.5 5.8C21.2 6.8 23.8 9.2 24.8 11.5C23.5 14.2 20.8 16.5 17 17.2C12 18 7 16.5 5 11.5Z"/><path d="M5 11.5L1.8 8V15L5 11.5Z"/><path d="M16.5 17.2C14 19.5 10.5 20.5 7.5 20.2"/><circle cx="20.8" cy="10.4" r="1.1" fill="currentColor"/></svg>`;
    case 'Ikan Mas':
      return `<svg width="16" height="16" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5C6.8 7.5 12 6.2 17.2 7.2C20.5 7.8 23.2 9.8 24.8 12.2C23.2 14.8 20.2 16.8 16.8 17.2C11.8 17.8 6.8 16.2 4.5 12.5Z"/><path d="M4.5 12.5L1.5 8.5L2.6 12.5L1.5 16.5L4.5 12.5Z"/><path d="M10.5 7.1C12.5 5 15.5 5 17.5 7.2"/><circle cx="20.6" cy="11.2" r="1" fill="currentColor"/></svg>`;
    case 'Bawal':
      return `<svg width="16" height="16" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12L14 4.2L24 11.5L14 19.5L5.5 12Z"/><path d="M5.5 12L2 8.2L3.2 12L2 15.8L5.5 12Z"/><circle cx="19.8" cy="11.2" r="1.1" fill="currentColor"/></svg>`;
    case 'Udang':
      return `<svg width="16" height="16" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 9.5C16.5 6.5 11.5 6.5 8.5 9.5C6 12 6 16 9.5 17.5C11.5 18.2 13.5 17.8 14.5 16.8"/><path d="M19 9.5L22.5 8.5L20 12.2"/><path d="M22.2 8.6C24.5 6.5 25.5 4.2 24.5 2.5"/><path d="M9.5 17.5L7.5 20.5L11.5 19.5"/><circle cx="20.4" cy="9.6" r="0.9" fill="currentColor"/></svg>`;
    case 'Benih':
      return `<svg width="16" height="16" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 8.5C8.5 6.5 12.5 6.5 15 8.5C12.5 10.5 8.5 10.5 6.5 8.5Z"/><path d="M6.5 8.5L4 6.5V10.5L6.5 8.5Z"/><path d="M12.5 15.5C14.8 13.5 19.2 13.5 22 15.5C19.2 17.5 14.8 17.5 12.5 15.5Z"/><path d="M12.5 15.5L9.8 13.5V17.5L12.5 15.5Z"/></svg>`;
    case 'Lainnya':
      return `<svg width="16" height="16" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 10.5C10 7.2 15.5 7 19.5 9.8C15.5 12.8 10 12.8 7.5 10.5Z"/><path d="M7.5 10.5L4.5 7.8V13.2L7.5 10.5Z"/><path d="M4 17.5C6.5 16 9 16 11.5 17.5C14 19 16.5 19 19 17.5C21 16.3 22.8 16.3 24.5 17.5"/></svg>`;
    case 'Nila':
    default:
      return `<svg width="16" height="16" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5C6.5 8 11.2 6.5 16 7C19.5 7.4 22.5 9.6 24.5 12C22.5 14.4 19.5 16.6 16 17C11.2 17.5 6.5 16 4 12.5Z"/><path d="M4 12.5L1.5 8.5V16.5L4 12.5Z"/><path d="M9.5 7.2L11 4.5L13 6.8L15 4.5L17 7.1"/><circle cx="20.5" cy="11.2" r="1.1" fill="currentColor"/></svg>`;
  }
}

type MarkerVariant = 'pokdakan' | 'konsumsi' | 'benih';

const markerIconCache = new Map<string, L.DivIcon>();

function getCommodityPinIcon(kind: FishIconKind, variant: MarkerVariant): L.DivIcon {
  const key = `${variant}:${kind}`;
  const cached = markerIconCache.get(key);
  if (cached) return cached;

  const palette =
    variant === 'pokdakan'
      ? { bg: '#133A2C', fg: '#22C55E', size: 34 }
      : variant === 'benih'
      ? { bg: '#D97706', fg: '#FEF3C7', size: 30 }
      : { bg: '#0E7490', fg: '#A5F3FC', size: 30 };

  const icon = L.divIcon({
    className: 'minakarta-map-pin',
    html: `<div style="width:${palette.size}px;height:${palette.size}px;display:flex;align-items:center;justify-content:center;background:${palette.bg};border:2.5px solid #ffffff;border-radius:9999px;box-shadow:0 4px 10px rgba(0,0,0,0.28);color:${palette.fg};">${getCommoditySvgMarkup(kind)}</div>`,
    iconSize: [palette.size, palette.size],
    iconAnchor: [palette.size / 2, palette.size],
    popupAnchor: [0, -(palette.size - 2)],
  });

  markerIconCache.set(key, icon);
  return icon;
}

interface PetaSebaranProps {
  pokdakanList: Pokdakan[];
  etalaseList: EtalaseProduksi[];
  heightClass?: string;
  center?: [number, number];
  zoom?: number;
  showCommodityFilter?: boolean;
  externalKomoditas?: 'Semua' | KomoditasEnum;
  externalKecamatan?: string;
  externalSegmenUsaha?: string;
}

export function PetaSebaran({
  pokdakanList,
  etalaseList,
  heightClass = 'h-[440px]',
  center = PURWAKARTA_CENTER,
  zoom = 11,
  showCommodityFilter = true,
  externalKomoditas,
  externalKecamatan,
  externalSegmenUsaha,
}: PetaSebaranProps) {
  const [selectedKomoditas, setSelectedKomoditas] = useState<'Semua' | KomoditasEnum>('Semua');

  const activeKomoditas = externalKomoditas ?? selectedKomoditas;

  const safeCenter: [number, number] = useMemo(() => {
    const lat = parseFiniteCoordinate(center?.[0]);
    const lng = parseFiniteCoordinate(center?.[1]);
    if (lat !== null && lng !== null) {
      return [lat, lng];
    }
    return PURWAKARTA_CENTER;
  }, [center]);

  const { mappablePokdakan, pondSpecificMarkers, activeByPokdakan } = useMemo(
    () =>
      filterMapMarkersByCommodity(pokdakanList, etalaseList, activeKomoditas, {
        kecamatan: externalKecamatan,
        segmenUsaha: externalSegmenUsaha,
      }),
    [pokdakanList, etalaseList, activeKomoditas, externalKecamatan, externalSegmenUsaha]
  );

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      {showCommodityFilter && (
        <div
          role="group"
          aria-label="Filter Jenis Ikan pada Peta"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-slate-200 bg-[#F8FAFC] px-4 py-2.5"
        >
          <span className="text-xs font-semibold text-slate-600 shrink-0 mr-1">
            Filter Komoditas Peta:
          </span>
          {CATEGORY_PILLS.map((kom) => {
            const active = selectedKomoditas === kom;
            return (
              <button
                key={kom}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedKomoditas(kom)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#133A2C] text-white shadow-xs'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-[#E8F3E8]/70 hover:text-[#133A2C]'
                }`}
              >
                <FishSpeciesIcon
                  kind={kom}
                  className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-[#22C55E]' : 'text-[#133A2C]/70'}`}
                />
                <span>{kom}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className={`relative w-full bg-slate-100 ${heightClass}`}>
        <MapContainer
          center={safeCenter}
          zoom={zoom}
          scrollWheelZoom={false}
          className="h-full w-full"
          style={{ minHeight: '300px', height: '100%', width: '100%' }}
        >
          <MapResizer center={safeCenter} zoom={zoom} />
          <GoogleBaseLayers />

          {/* Primary Pokdakan HQ Markers */}
          {mappablePokdakan.map((pk) => {
            const pkLat = Number(pk.latitude);
            const pkLng = Number(pk.longitude);
            const activeStocks = activeByPokdakan.get(pk.id) ?? [];
            const primaryStock = activeStocks[0];
            const primaryCat = primaryStock?.kategori_produk ?? 'Konsumsi';
            const iconKind: FishIconKind = primaryStock
              ? primaryCat === 'Benih'
                ? 'Benih'
                : (primaryStock.komoditas as KomoditasEnum)
              : 'Nila';

            const waHref = buildWhatsAppUrl({
              noWa: pk.no_wa,
              namaKelompok: pk.nama_kelompok,
              kecamatan: pk.kecamatan,
              komoditas: primaryStock ? primaryStock.komoditas : 'ikan budidaya',
              estimasiJumlah: primaryStock ? primaryStock.estimasi_tonase_kg : 0,
              kategoriProduk: primaryCat,
            });

            return (
              <Marker
                key={`pk-${pk.id}`}
                position={[pkLat, pkLng]}
                icon={getCommodityPinIcon(iconKind, 'pokdakan')}
              >
                <Popup minWidth={240} maxWidth={290}>
                  <div className="space-y-2 text-slate-800">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
                        {pk.tipe_pelaku === 'Perorangan' ? 'Pembudidaya Mandiri' : 'Pokdakan Utama'}
                      </p>
                      <p className="text-sm font-bold text-[#133A2C] leading-snug">
                        {pk.nama_kelompok}
                      </p>
                      <p className="text-xs text-slate-500">
                        Desa {pk.desa}, Kec. {pk.kecamatan} · {pk.jenis_kolam}
                      </p>
                      <div className="mt-1">
                        <CertificationBadge sertifikasi={pk.sertifikasi} />
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-2">
                      <p className="text-xs font-semibold text-slate-700 mb-1">
                        Stok Aktif Dilaporkan ({activeStocks.length})
                      </p>
                      {activeStocks.length > 0 ? (
                        <ul className="space-y-1 text-xs text-slate-600">
                          {activeStocks.slice(0, 3).map((st) => {
                            const cat = st.kategori_produk ?? 'Konsumsi';
                            return (
                              <li key={st.id} className="flex items-center justify-between gap-2">
                                <span>
                                  {cat === 'Benih' ? `Benih ${st.komoditas}` : st.komoditas}
                                </span>
                                <span className="font-semibold text-slate-900 font-mono-tabular">
                                  {formatStockQuantity(st.estimasi_tonase_kg, cat)}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      ) : (
                        <p className="text-xs text-slate-500">Belum ada stok aktif.</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Link
                        to={`/pokdakan/${pk.id}`}
                        className="minakarta-popup-profile inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap"
                      >
                        <span>Lihat Profil</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="minakarta-popup-wa inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#133A2C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
                      >
                        <MessageCircle className="h-3 w-3 text-[#22C55E]" aria-hidden="true" />
                        <span>Chat WA</span>
                      </a>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Pond-Specific Etalase Stock Markers */}
          {pondSpecificMarkers.map(({ item, pokdakan, lat, lng }) => {
            const cat = item.kategori_produk ?? 'Konsumsi';
            const variant: MarkerVariant = cat === 'Benih' ? 'benih' : 'konsumsi';
            const iconKind: FishIconKind = cat === 'Benih' ? 'Benih' : item.komoditas;
            const effectiveLoc = getEffectiveEtalaseLocation(item, pokdakan);
            const effectiveWa = getEffectiveEtalaseContact(item, pokdakan);

            const waHref = buildWhatsAppUrl({
              noWa: effectiveWa,
              namaKelompok: pokdakan.nama_kelompok,
              kecamatan: effectiveLoc.kecamatan,
              komoditas: item.komoditas,
              estimasiJumlah: item.estimasi_tonase_kg,
              kategoriProduk: cat,
            });

            return (
              <Marker
                key={`pond-${item.id}`}
                position={[lat, lng]}
                icon={getCommodityPinIcon(iconKind, variant)}
              >
                <Popup minWidth={240} maxWidth={290}>
                  <div className="space-y-2 text-slate-800">
                    <div>
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          cat === 'Benih'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-cyan-100 text-cyan-900'
                        }`}
                      >
                        {cat === 'Benih' ? 'Kolam Benih Ikan' : 'Kolam Ikan Konsumsi'}
                      </span>
                      <p className="mt-1 text-sm font-bold text-[#133A2C] leading-snug">
                        {cat === 'Benih' ? `Benih ${item.komoditas}` : item.komoditas} ·{' '}
                        <span className="font-mono-tabular">
                          {formatStockQuantity(item.estimasi_tonase_kg, cat)}
                        </span>
                      </p>
                      <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                        <User className="h-3 w-3 text-slate-400 shrink-0" aria-hidden="true" />
                        <span>Pemilik Kolam: {item.nama_pembudidaya}</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Desa {effectiveLoc.desa}, Kec. {effectiveLoc.kecamatan}
                      </p>
                    </div>

                    <div className="border-t border-slate-100 pt-2 text-xs space-y-1">
                      <p className="font-semibold text-slate-700">{pokdakan.nama_kelompok}</p>
                      <CertificationBadge sertifikasi={pokdakan.sertifikasi} />
                      <p className="text-slate-600 pt-0.5">
                        Estimasi Harga:{' '}
                        <span className="font-semibold text-slate-900 font-mono-tabular">
                          {formatHargaPerUnit(item.harga_per_kg, cat)}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <Link
                        to={`/pokdakan/${pokdakan.id}`}
                        className="minakarta-popup-profile inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#133A2C] hover:bg-slate-50 whitespace-nowrap"
                      >
                        <span>Lihat Profil</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="minakarta-popup-wa inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#133A2C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1a4e3b] whitespace-nowrap"
                      >
                        <MessageCircle className="h-3 w-3 text-[#22C55E]" aria-hidden="true" />
                        <span>Chat WA</span>
                      </a>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Compact Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-3 w-3 rounded-full bg-[#133A2C] ring-2 ring-emerald-200" aria-hidden="true" />
            Titik Utama Pokdakan
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-3 w-3 rounded-full bg-[#0E7490] ring-2 ring-cyan-200" aria-hidden="true" />
            Kolam Ikan Konsumsi (ikon per spesies)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
            <span className="h-3 w-3 rounded-full bg-[#D97706] ring-2 ring-amber-200" aria-hidden="true" />
            Kolam Benih Ikan
          </span>
        </div>
        <span className="font-mono-tabular font-semibold text-[#133A2C]">
          {mappablePokdakan.length} Lokasi Pokdakan · {pondSpecificMarkers.length} Titik Kolam Khusus
        </span>
      </div>
    </div>
  );
}
