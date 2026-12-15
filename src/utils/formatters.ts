/**
 * Cleans non-digit characters and normalizes Indonesian WhatsApp numbers to 628xxx format.
 */
export function formatNomorWA(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

/**
 * Resolves a WhatsApp number or email input into the underlying Supabase Auth email.
 * - Inputs containing `@` (e.g. Super Admin accounts) are preserved lowercase.
 * - Phone inputs are normalized via `formatNomorWA` into `<nomor>@minakarta.id`.
 */
export function resolveLoginEmailFromInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) {
    return trimmed.toLowerCase();
  }
  const normalizedWa = formatNomorWA(trimmed);
  if (normalizedWa.length < 10 || !normalizedWa.startsWith('62')) {
    return '';
  }
  return `${normalizedWa}@minakarta.id`;
}

/**
 * Extracts the object path inside Supabase Storage bucket `foto-ikan` from a public/signed URL.
 * Returns null if the URL is empty or belongs to a different bucket/domain.
 */
export function extractFotoIkanStoragePath(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const markers = [
    '/storage/v1/object/public/foto-ikan/',
    '/storage/v1/object/sign/foto-ikan/',
    '/storage/v1/object/authenticated/foto-ikan/',
    '/foto-ikan/',
  ];

  for (const marker of markers) {
    const idx = trimmed.indexOf(marker);
    if (idx !== -1) {
      const rawPath = trimmed.slice(idx + marker.length).split('?')[0].split('#')[0];
      if (!rawPath) return null;
      try {
        return decodeURIComponent(rawPath);
      } catch {
        return rawPath;
      }
    }
  }
  return null;
}

/**
 * Computes full days elapsed since an ISO timestamp.
 */
export function getDaysSinceUpdate(isoDate: string, now: Date = new Date()): number {
  const updated = new Date(isoDate);
  if (Number.isNaN(updated.getTime())) return 0;
  const diffMs = now.getTime() - updated.getTime();
  if (diffMs <= 0) return 0;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Returns true when stock information is older than 14 days (> 2 weeks).
 */
export function isStockStaleOver14Days(isoDate: string, now: Date = new Date()): boolean {
  return getDaysSinceUpdate(isoDate, now) > 14;
}
