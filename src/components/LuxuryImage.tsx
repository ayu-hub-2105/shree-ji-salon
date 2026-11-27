import React, { useState } from 'react';
import { Scissors } from 'lucide-react';

interface LuxuryImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  eager?: boolean;
  darkFallback?: boolean;
}

export const LuxuryImage: React.FC<LuxuryImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  eager = false,
  darkFallback = false,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-6 text-center ${
          darkFallback
            ? 'bg-gradient-to-br from-[#1C1917] via-[#141210] to-[#0B0A09] text-[#FAF7F2]/80'
            : 'bg-gradient-to-br from-[#F5EFE4] via-[#EFE7D8] to-[#E5D8C1] text-[#4A433C]'
        } ${className}`}
        role="img"
        aria-label={alt}
      >
        <Scissors className="w-7 h-7 text-[#D4AF63] mb-2 opacity-85" strokeWidth={1.35} />
        <span className={`font-serif text-base ${darkFallback ? 'text-[#FAF7F2]' : 'text-[#0F0E0D]'}`}>
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`contrast-[1.03] saturate-[1.07] ${className}`}
      loading={eager ? 'eager' : 'lazy'}
    />
  );
};
