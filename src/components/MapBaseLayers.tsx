import { useEffect } from 'react';
import { LayersControl, TileLayer, useMap } from 'react-leaflet';

export const GOOGLE_SATELLITE_HYBRID_URL =
  'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}';
export const GOOGLE_STREETS_URL = 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}';

/**
 * Ensures Leaflet recalculates container dimensions after mount, coordinate updates,
 * and window resizes so map tiles never render as an uninitialized grey box.
 */
export function MapResizer({
  center,
  zoom,
}: {
  center?: [number, number];
  zoom?: number;
}) {
  const map = useMap();

  useEffect(() => {
    const runInvalidate = () => {
      map.invalidateSize({ animate: false });
    };

    const timer = window.setTimeout(runInvalidate, 300);
    window.addEventListener('resize', runInvalidate);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', runInvalidate);
    };
  }, [map]);

  useEffect(() => {
    if (
      center &&
      Number.isFinite(center[0]) &&
      Number.isFinite(center[1])
    ) {
      map.setView([Number(center[0]), Number(center[1])], zoom ?? map.getZoom(), {
        animate: false,
      });
      const timer = window.setTimeout(() => {
        map.invalidateSize({ animate: false });
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [map, center, zoom]);

  return null;
}

/**
 * Renders top-right LayersControl defaulting to Google Satellite Hybrid
 * with Google Streets as the secondary base layer.
 */
export function GoogleBaseLayers() {
  return (
    <LayersControl position="topright">
      <LayersControl.BaseLayer checked name="Google Satellite Hybrid">
        <TileLayer
          url={GOOGLE_SATELLITE_HYBRID_URL}
          maxZoom={20}
          attribution="&copy; Google"
        />
      </LayersControl.BaseLayer>
      <LayersControl.BaseLayer name="Google Streets">
        <TileLayer
          url={GOOGLE_STREETS_URL}
          maxZoom={20}
          attribution="&copy; Google"
        />
      </LayersControl.BaseLayer>
    </LayersControl>
  );
}
