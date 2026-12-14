import { CalendarClock, CheckCircle2, Clock3, Waves } from 'lucide-react';
import { STATUS_LABELS } from '../lib/constants';
import type { StatusPanenEnum } from '../types/database';

interface StatusLabelProps {
  status: StatusPanenEnum;
  overlay?: boolean;
}

export function StatusLabel({ status, overlay = false }: StatusLabelProps) {
  const styles: Record<StatusPanenEnum, string> = overlay
    ? {
        SIAP_PANEN: 'bg-[#22C55E] text-[#052e16]',
        ESTIMASI_PANEN: 'bg-[#F59E0B] text-[#451a03]',
        MASA_PEMELIHARAAN: 'bg-[#3B82F6] text-white',
        TERJUAL: 'bg-slate-700 text-white',
      }
    : {
        SIAP_PANEN: 'bg-[#E8F3E8] text-[#133A2C] border border-[#22C55E]/40',
        ESTIMASI_PANEN: 'bg-amber-50 text-amber-900 border border-[#F59E0B]/40',
        MASA_PEMELIHARAAN: 'bg-blue-50 text-blue-900 border border-[#3B82F6]/40',
        TERJUAL: 'bg-slate-100 text-slate-700 border border-slate-200',
      };

  const Icon =
    status === 'SIAP_PANEN'
      ? CheckCircle2
      : status === 'ESTIMASI_PANEN'
        ? CalendarClock
        : status === 'MASA_PEMELIHARAAN'
          ? Waves
          : Clock3;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${styles[status]}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}
