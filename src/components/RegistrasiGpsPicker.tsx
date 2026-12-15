import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CheckCircle2, Crosshair, Loader2, MapPin } from 'lucide-react';
import { MapContainer, Marker, useMap, useMapEvents } from 'react-leaflet';
import { PURWAKARTA_CENTER } from '../lib/constants';
import { GoogleBaseLayers, MapResizer } from './MapBaseLayers';

const regPinIcon = L.divIcon({
  className: 'minakarta-reg-pin',
  html: `<div style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;background:#133A2C;border:3px solid #ffffff;border-radius:9999px;box-shadow:0 4px 12px rgba(0,0,0,0.35);color:#22C55E;">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
  </div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
});

function RegMapEvents({
  latitude,
  longitude,
  onSelect,
}: {
  latitude: number | null;
  longitude: number | null;
  onSelect: (lat: number, lng: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (latitude !== null && longitude !== null) {
      map.panTo([latitude, longitude], { animate: true });
    }
  }, [latitude, longitude, map]);

  useMapEvents({
    click(e) {
      onSelect(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });

  return null;
}

interface RegistrasiGpsPickerProps {
  latitude: number | null;
  longitude: number | null;
  onChange: (lat: number, lng: number) => void;
}

export function RegistrasiGpsPicker({
  latitude,
  longitude,
  onChange,
}: RegistrasiGpsPickerProps) {
  const [locating, setLocating] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const hasCoords =
    latitude !== null &&
    longitude !== null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const mapCenter: [number, number] = hasCoords
    ? [latitude, longitude]
    : PURWAKARTA_CENTER;

  const handleDetectGps = () => {
    setGpsNotice(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsNotice({
        type: 'error',
        text: 'Perangkat tidak mendukung GPS otomatis. Silakan klik langsung titik kolam Anda pada peta satelit di bawah.',
      });
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        onChange(nextLat, nextLng);
        setGpsNotice({
          type: 'success',
          text: 'Lokasi GPS berhasil diambil! Anda masih bisa menggeser pin jika ingin menyesuaikan.',
        });
        setLocating(false);
      },
      () => {
        setGpsNotice({
          type: 'error',
          text: 'Izin lokasi ditolak atau GPS perangkat belum aktif. Klik langsung pada peta satelit untuk menandai kolam.',
        });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const markerEvents = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker) {
          const pos = marker.getLatLng();
          onChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
          setGpsNotice({
            type: 'success',
            text: 'Titik lokasi kolam diperbarui dari geseran pin.',
          });
        }
      },
    }),
    [onChange]
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-bold text-[#133A2C]">
            Titik Lokasi Kolam / KJA <span className="text-red-600">*</span>
          </p>
          <p className="text-xs text-slate-500">
            Wajib ditandai agar kolam atau KJA Anda muncul di Peta Sebaran Purwakarta.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDetectGps}
          disabled={locating}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#133A2C] px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#1a4e3b] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          {locating ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#22C55E]" aria-hidden="true" />
          ) : (
            <Crosshair className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
          )}
          <span>{locating ? 'Mengambil GPS...' : 'Ambil Lokasi GPS Saya Sekarang'}</span>
        </button>
      </div>

      <div className="h-56 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
        <MapContainer
          center={mapCenter}
          zoom={hasCoords ? 15 : 12}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <MapResizer center={mapCenter} />
          <GoogleBaseLayers />
          <RegMapEvents
            latitude={latitude}
            longitude={longitude}
            onSelect={(nextLat, nextLng) => {
              onChange(nextLat, nextLng);
              setGpsNotice({
                type: 'success',
                text: 'Titik lokasi kolam ditandai dari peta.',
              });
            }}
          />
          {hasCoords && (
            <Marker
              draggable
              eventHandlers={markerEvents}
              position={[latitude, longitude]}
              icon={regPinIcon}
              ref={markerRef}
            />
          )}
        </MapContainer>
      </div>

      {hasCoords ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-[#E8F3E8] px-3.5 py-2 text-xs text-[#133A2C]">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" aria-hidden="true" />
            <span>Titik lokasi terpasang</span>
          </span>
          <span className="font-mono-tabular font-bold">
            {latitude.toFixed(6)}, {longitude.toFixed(6)}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900">
          <MapPin className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
          <span>
            Klik tombol &ldquo;Ambil Lokasi GPS Saya Sekarang&rdquo; atau ketuk langsung posisi
            kolam pada peta satelit di atas.
          </span>
        </div>
      )}

      {gpsNotice && (
        <p
          role="status"
          className={`text-xs font-medium ${
            gpsNotice.type === 'error' ? 'text-amber-800' : 'text-[#133A2C]'
          }`}
        >
          {gpsNotice.text}
        </p>
      )}
    </div>
  );
}
