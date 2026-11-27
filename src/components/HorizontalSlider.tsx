import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalSliderProps {
  children: React.ReactNode;
  itemCount: number;
  ariaLabel: string;
  autoPlayInterval?: number;
  paused?: boolean;
  darkTheme?: boolean;
  resetKey?: string | number;
}

export const HorizontalSlider: React.FC<HorizontalSliderProps> = ({
  children,
  itemCount,
  ariaLabel,
  autoPlayInterval,
  paused = false,
  darkTheme = false,
  resetKey,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);

  const getStepWidth = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.children.length === 0) return 320;
    const first = track.children[0] as HTMLElement;
    const style = window.getComputedStyle(track);
    const gap = parseFloat(style.columnGap || style.gap || '20') || 20;
    return first.getBoundingClientRect().width + gap;
  }, []);

  const scrollToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || itemCount === 0) return;
      const clamped = ((index % itemCount) + itemCount) % itemCount;
      const step = getStepWidth();
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const target = Math.min(clamped * step, maxScroll);
      track.scrollTo({ left: target, behavior: 'smooth' });
      setActiveIndex(clamped);
    },
    [getStepWidth, itemCount]
  );

  const handleNext = useCallback(() => {
    const track = trackRef.current;
    if (!track || itemCount <= 1) return;
    const step = getStepWidth();
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);

    // If we are near or at the rightmost end, loop cleanly back to the start
    if (track.scrollLeft >= maxScroll - 16) {
      track.scrollTo({ left: 0, behavior: 'smooth' });
      setActiveIndex(0);
    } else {
      const nextLeft = Math.min(track.scrollLeft + step, maxScroll);
      track.scrollTo({ left: nextLeft, behavior: 'smooth' });
      setActiveIndex((prev) => Math.min(prev + 1, itemCount - 1));
    }
  }, [getStepWidth, itemCount]);

  const handlePrev = useCallback(() => {
    const track = trackRef.current;
    if (!track || itemCount <= 1) return;
    const step = getStepWidth();
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);

    if (track.scrollLeft <= 16) {
      track.scrollTo({ left: maxScroll, behavior: 'smooth' });
      setActiveIndex(Math.max(0, itemCount - 1));
    } else {
      const prevLeft = Math.max(0, track.scrollLeft - step);
      track.scrollTo({ left: prevLeft, behavior: 'smooth' });
      setActiveIndex((prev) => Math.max(0, prev - 1));
    }
  }, [getStepWidth, itemCount]);

  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const step = getStepWidth();
    if (step <= 0) return;
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    if (maxScroll > 0 && track.scrollLeft >= maxScroll - 12) {
      setActiveIndex(Math.max(0, itemCount - 1));
      return;
    }
    const idx = Math.round(track.scrollLeft / step);
    setActiveIndex(Math.max(0, Math.min(itemCount - 1, idx)));
  }, [getStepWidth, itemCount]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: 0, behavior: 'auto' });
    setActiveIndex(0);
  }, [resetKey]);

  useEffect(() => {
    if (!autoPlayInterval || autoPlayInterval <= 0 || itemCount <= 1 || paused || isInteracting) {
      return;
    }
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      handleNext();
    }, autoPlayInterval);

    return () => window.clearInterval(timer);
  }, [autoPlayInterval, itemCount, paused, isInteracting, handleNext]);

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onMouseEnter={() => setIsInteracting(true)}
      onMouseLeave={() => setIsInteracting(false)}
      onTouchStart={() => setIsInteracting(true)}
      onTouchEnd={() => {
        window.setTimeout(() => setIsInteracting(false), 1800);
      }}
      onFocusCapture={() => setIsInteracting(true)}
      onBlurCapture={() => setIsInteracting(false)}
    >
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex gap-4 sm:gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-2 -mx-1 px-1"
      >
        {children}
      </div>

      {itemCount > 1 && (
        <div className="mt-5 sm:mt-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5" aria-label="Slide indicators">
            {Array.from({ length: Math.min(itemCount, 8) }).map((_, idx) => {
              const isActive = activeIndex === idx || (idx === 7 && activeIndex >= 7);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => scrollToIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    isActive
                      ? darkTheme
                        ? 'w-6 bg-[#E2C27D]'
                        : 'w-6 bg-[#A87C2D]'
                      : darkTheme
                        ? 'w-2 bg-white/25 hover:bg-white/45'
                        : 'w-2 bg-[#1C1917]/20 hover:bg-[#A87C2D]/50'
                  }`}
                />
              );
            })}
            <span
              className={`ml-2 text-[11px] font-medium tabular-nums ${
                darkTheme ? 'text-[#FAF7F2]/65' : 'text-[#4A433C]'
              }`}
            >
              {activeIndex + 1} / {itemCount}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={`Previous ${ariaLabel}`}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                darkTheme
                  ? 'bg-[#1B1816] border-[#D4AF63]/35 text-[#FAF7F2] hover:border-[#D4AF63] hover:text-[#E2C27D]'
                  : 'bg-white border-[#C49A45]/45 text-[#0F0E0D] hover:border-[#A87C2D] hover:bg-[#F5EFE4]'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={`Next ${ariaLabel}`}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                darkTheme
                  ? 'bg-[#1B1816] border-[#D4AF63]/35 text-[#FAF7F2] hover:border-[#D4AF63] hover:text-[#E2C27D]'
                  : 'bg-white border-[#C49A45]/45 text-[#0F0E0D] hover:border-[#A87C2D] hover:bg-[#F5EFE4]'
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
