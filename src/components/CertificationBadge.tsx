import { ShieldCheck } from 'lucide-react';
import { hasValidCertification } from '../lib/aquaculture';
import type { SertifikasiEnum } from '../types/database';

interface CertificationBadgeProps {
  sertifikasi?: SertifikasiEnum;
  nomorSertifikat?: string | null;
  showNumber?: boolean;
}

export function CertificationBadge({
  sertifikasi,
  nomorSertifikat,
  showNumber = false,
}: CertificationBadgeProps) {
  if (!hasValidCertification({ sertifikasi })) {
    return null;
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-900 whitespace-nowrap"
      title={nomorSertifikat ? `No. Sertifikat: ${nomorSertifikat}` : undefined}
    >
      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
      <span>Tersertifikasi {sertifikasi}</span>
      {showNumber && nomorSertifikat ? (
        <span className="font-mono-tabular text-[11px] font-medium text-sky-700">
          · {nomorSertifikat}
        </span>
      ) : null}
    </span>
  );
}
