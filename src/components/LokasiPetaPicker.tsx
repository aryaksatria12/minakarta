import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair } from 'lucide-react';
import { MapContainer, Marker, useMap, useMapEvents } from 'react-leaflet';
import { formatCoordinatePair, parseCoordinatePair } from '../lib/aquaculture';
import { PURWAKARTA_CENTER } from '../lib/constants';
import { GoogleBaseLayers, MapResizer } from './MapBaseLayers';

const pickerPinIcon = L.divIcon({
  className: 'minakarta-picker-pin',
  html: `<div style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;background:#133A2C;border:3px solid #ffffff;border-radius:9999px;box-shadow:0 4px 12px rgba(0,0,0,0.3);color:#22C55E;">
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
  </div>`,
  iconSize: [34, 34],
  iconAnchor: [17, 34],
});

function MapInteractionHandler({
  lat,
  lng,
  onChange,
}: {
  lat: number;
  lng: number;
  onChange: (nextLat: number, nextLng: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    map.panTo([lat, lng], { animate: true });
  }, [lat, lng, map]);

  useMapEvents({
    click(e) {
      onChange(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });

  return null;
}

interface LokasiPetaPickerProps {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
  mapHeightClass?: string;
  inputId?: string;
}

export function LokasiPetaPicker({
  latitude,
  longitude,
  onChange,
  mapHeightClass = 'h-56',
  inputId = 'lokasi-gps-input',
}: LokasiPetaPickerProps) {
  const parsedLat = Number(latitude);
  const parsedLng = Number(longitude);
  const safeLat = Number.isFinite(parsedLat) ? parsedLat : PURWAKARTA_CENTER[0];
  const safeLng = Number.isFinite(parsedLng) ? parsedLng : PURWAKARTA_CENTER[1];

  const [coordText, setCoordText] = useState(formatCoordinatePair(safeLat, safeLng));
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    setCoordText(formatCoordinatePair(safeLat, safeLng));
  }, [safeLat, safeLng]);

  const handleTextChange = (val: string) => {
    setCoordText(val);
    setGpsStatus(null);
    const parsed = parseCoordinatePair(val);
    if (parsed) {
      onChange(parsed.lat, parsed.lng);
    }
  };

  const handleDetectGps = () => {
    setGpsStatus(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('Perangkat atau browser tidak mendukung GPS otomatis.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(6));
        const nextLng = Number(pos.coords.longitude.toFixed(6));
        onChange(nextLat, nextLng);
        setCoordText(formatCoordinatePair(nextLat, nextLng));
        setGpsStatus('Koordinat GPS perangkat berhasil diambil.');
        setLocating(false);
      },
      () => {
        setGpsStatus('Izin lokasi ditolak atau GPS belum aktif. Klik peta untuk menandai manual.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const markerEvents = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker) {
          const pos = marker.getLatLng();
          onChange(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
        }
      },
    }),
    [onChange]
  );

  return (
    <div className="grid gap-4 lg:grid-cols-12 items-start">
      {/* Left 7 cols: Interactive Map */}
      <div className="lg:col-span-7 space-y-1.5">
        <p className="block text-xs font-semibold text-slate-700">
          Titik Lokasi: Klik peta atau geser pin
        </p>
        <div
          className={`w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 ${mapHeightClass}`}
        >
          <MapContainer
            center={[safeLat, safeLng]}
            zoom={14}
            scrollWheelZoom={false}
            className="h-full w-full"
          >
            <MapResizer center={[safeLat, safeLng]} />
            <GoogleBaseLayers />
            <MapInteractionHandler lat={safeLat} lng={safeLng} onChange={onChange} />
            <Marker
              draggable
              eventHandlers={markerEvents}
              position={[safeLat, safeLng]}
              icon={pickerPinIcon}
              ref={markerRef}
            />
          </MapContainer>
        </div>
      </div>

      {/* Right 5 cols: Combined GPS Input + Crosshair GPS Button */}
      <div className="lg:col-span-5 space-y-2">
        <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700">
          Koordinat GPS (lat, lng)
        </label>
        <div className="relative flex items-center">
          <input
            id={inputId}
            type="text"
            value={coordText}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder="-6.5569, 107.4434"
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 pl-3.5 pr-11 text-sm font-mono-tabular text-slate-900 focus:border-[#133A2C] focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={handleDetectGps}
            disabled={locating}
            title="Ambil lokasi GPS perangkat saat ini"
            aria-label="Ambil koordinat GPS otomatis"
            className="absolute right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8F3E8] text-[#133A2C] transition-colors hover:bg-[#133A2C] hover:text-white disabled:opacity-50"
          >
            <Crosshair className={`h-4 w-4 ${locating ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>
        <p className="text-xs leading-relaxed text-slate-500">
          Koordinat otomatis terisi saat peta diklik atau pin digeser.
        </p>
        {gpsStatus && (
          <p className="text-xs font-medium text-[#133A2C]" role="status">
            {gpsStatus}
          </p>
        )}
      </div>
    </div>
  );
}
