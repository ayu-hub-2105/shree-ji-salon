import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { LuxuryImage } from '../components/LuxuryImage';
import { GalleryLightbox } from '../components/GalleryLightbox';

export const GalleryPage: React.FC = () => {
  const { data, loading } = useSalon();
  const [category, setCategory] = useState('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const items = data?.gallery || [];
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.category)))],
    [items]
  );

  const filtered = useMemo(() => {
    if (category === 'All') return items;
    return items.filter((i) => i.category === category);
  }, [items, category]);

  return (
    <div className="py-14 lg:py-20 bg-[#FAF7F2] min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#A87C2D] hover:text-[#0F0E0D] mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </Link>
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
            Visual Archive · Indore
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#0F0E0D] mt-2">
            Salon Gallery & Transformations
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#4A433C] leading-relaxed">
            Explore our Indore styling sanctuary, signature hair transformations, bridal artistry,
            skincare suites, and Before & After rituals. Click any frame to inspect in detail.
          </p>
        </div>

        <div className="mt-8 flex items-center gap-1.5 p-1.5 bg-white border border-[#C49A45]/30 rounded-xl shadow-xs w-full sm:w-fit overflow-x-auto no-scrollbar sm:flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#0F0E0D] text-[#E2C27D]'
                  : 'text-[#4A433C] hover:text-[#0F0E0D] hover:bg-[#F5EFE4]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="aspect-[4/3] rounded-xl bg-[#F5EFE4] animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 rounded-xl bg-white border border-[#C49A45]/25 text-center text-sm text-[#4A433C]">
              No gallery frames in this category yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-[#C49A45]/30 hover:border-[#C49A45]/70 bg-[#F5EFE4] shadow-sm hover:shadow-[0_16px_34px_-10px_rgba(168,124,45,0.24)] transition-all text-left"
                >
                  <LuxuryImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover brightness-[1.03] contrast-[1.04] saturate-[1.08] transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09]/85 via-[#0B0A09]/18 to-transparent flex flex-col justify-end p-5">
                    <span className="text-xs font-semibold text-[#E2C27D]">
                      {item.category}
                      {item.isBeforeAfter ? ' · Before & After' : ''}
                    </span>
                    <h2 className="font-serif text-xl text-[#FAF7F2] mt-0.5">{item.title}</h2>
                    {item.caption && (
                      <p className="text-xs text-[#FAF7F2]/80 mt-1 line-clamp-1">{item.caption}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <GalleryLightbox
        items={filtered}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
};
