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
