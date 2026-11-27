import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GalleryItem } from '../types/salon';
import { LuxuryImage } from './LuxuryImage';

interface GalleryLightboxProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

export const GalleryLightbox: React.FC<GalleryLightboxProps> = ({
  items,
  activeIndex,
  onClose,
  onNavigate,
}) => {
  const [showBefore, setShowBefore] = useState(false);

  useEffect(() => {
    setShowBefore(false);
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onNavigate((activeIndex + 1) % items.length);
      if (e.key === 'ArrowLeft') onNavigate((activeIndex - 1 + items.length) % items.length);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, items.length, onClose, onNavigate]);

  if (activeIndex === null || !items[activeIndex]) return null;
  const current = items[activeIndex];
  const displaySrc =
    current.isBeforeAfter && showBefore && current.beforeImageUrl
      ? current.beforeImageUrl
      : current.imageUrl;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F0E0D]/95 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close lightbox"
        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/15 text-white hover:bg-[#D4AF63] hover:text-[#0F0E0D] flex items-center justify-center transition-colors"
      >
        <X className="w-5 h-5" />
      </button>

      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
            aria-label="Previous image"
            className="hidden sm:flex absolute left-4 lg:left-8 w-11 h-11 rounded-full bg-white/15 text-white hover:bg-[#D4AF63] hover:text-[#0F0E0D] items-center justify-center transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate((activeIndex + 1) % items.length)}
            aria-label="Next image"
            className="hidden sm:flex absolute right-4 lg:right-8 w-11 h-11 rounded-full bg-white/15 text-white hover:bg-[#D4AF63] hover:text-[#0F0E0D] items-center justify-center transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      <div className="max-w-4xl w-full flex flex-col gap-4">
        <div className="aspect-[4/3] sm:aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#1C1917] border border-[#D4AF63]/30">
          <LuxuryImage
            src={displaySrc}
            alt={current.title}
            className="w-full h-full object-contain bg-[#0F0E0D]"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[#FAF7F2]">
          <div>
            <p className="text-xs font-medium text-[#E2C27D]">
              {current.category} · {activeIndex + 1} / {items.length}
            </p>
            <h3 className="font-serif text-xl sm:text-2xl mt-0.5">{current.title}</h3>
            {current.caption && <p className="text-sm text-[#FAF7F2]/80 mt-1">{current.caption}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
            {items.length > 1 && (
              <div className="flex sm:hidden items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
                  aria-label="Previous image"
                  className="px-3 py-2 rounded-lg bg-white/15 text-white text-xs font-medium inline-flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate((activeIndex + 1) % items.length)}
                  aria-label="Next image"
                  className="px-3 py-2 rounded-lg bg-white/15 text-white text-xs font-medium inline-flex items-center gap-1"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {current.isBeforeAfter && current.beforeImageUrl && (
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white/10 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowBefore(false)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    !showBefore ? 'bg-[#D4AF63] text-[#0F0E0D]' : 'text-white/85 hover:text-white'
                  }`}
                >
                  After Look
                </button>
                <button
                  type="button"
                  onClick={() => setShowBefore(true)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    showBefore ? 'bg-[#D4AF63] text-[#0F0E0D]' : 'text-white/85 hover:text-white'
                  }`}
                >
                  Before
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
