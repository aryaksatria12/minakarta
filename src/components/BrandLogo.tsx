import { useState } from 'react';
import { Fish } from 'lucide-react';

const BRAND_LOGO_SRC = '/assets/aistudio/Gemini_Generated_Image_hc8o1shc8o1shc8o_cb50f3ad.jpeg';

interface BrandLogoProps {
  inverted?: boolean;
  size?: 'sm' | 'lg';
}

export function BrandLogo({ inverted = false, size = 'sm' }: BrandLogoProps) {
  const [imgError, setImgError] = useState(false);
  const isLarge = size === 'lg';

  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0">
      {!imgError ? (
        <img
          src={BRAND_LOGO_SRC}
          alt="Logo MinaKarta Purwakarta"
          onError={() => setImgError(true)}
          className={
            isLarge
              ? 'h-14 w-14 sm:h-16 sm:w-16 rounded-full object-contain bg-white shadow-sm ring-2 ring-white/25'
              : 'h-9 w-9 rounded-full object-contain bg-white ring-1 ring-slate-200/80'
          }
        />
      ) : (
        <span
          className={`inline-flex items-center justify-center rounded-full ${
            isLarge ? 'h-14 w-14 sm:h-16 sm:w-16' : 'h-9 w-9'
          } ${inverted ? 'bg-white/15 text-[#22C55E]' : 'bg-[#133A2C] text-[#22C55E]'}`}
        >
          <Fish className={isLarge ? 'h-8 w-8' : 'h-5 w-5'} aria-hidden="true" />
        </span>
      )}
      <span
        className={`font-extrabold tracking-tight whitespace-nowrap ${
          isLarge ? 'text-2xl' : 'text-lg'
        } ${inverted ? 'text-white' : 'text-[#133A2C]'}`}
      >
        MinaKarta
      </span>
    </span>
  );
}
