import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { ServiceCard } from '../components/ServiceCard';

export const ServicesPage: React.FC = () => {
  const { data, loading, selectedServiceIds } = useSalon();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const services = data?.services || [];
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(services.map((s) => s.category)))],
    [services]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      const catOk = category === 'All' || s.category === category;
      const searchOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [services, category, search]);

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
            Service Directory · Indore
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#0F0E0D] mt-2 [text-wrap:balance]">
            Hair, Skin, Bridal Makeup & Grooming
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#4A433C] leading-relaxed">
            Select one or more services to build a custom salon session, view ritual details, and
            reserve your preferred time slot online.
          </p>
        </div>

        {/* Search & Category Filter Controls */}
        <div className="mt-8 sm:mt-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 p-1.5 bg-white border border-[#C49A45]/30 rounded-xl shadow-xs overflow-x-auto no-scrollbar sm:flex-wrap">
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

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#A87C2D] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search haircut, keratin, bridal..."
              aria-label="Search salon services"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#C49A45]/35 text-sm text-[#1C1917] placeholder:text-[#4A433C]/70 focus:outline-none focus:border-[#A87C2D]"
            />
          </div>
        </div>

        {/* Multi-service Selection Banner */}
        {selectedServiceIds.length > 0 && (
          <div className="mt-6 p-4 rounded-xl bg-[#110F0E] border border-[#D4AF63]/30 text-[#FAF7F2] flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <p className="text-sm tabular-nums">
              <span className="font-semibold text-[#E2C27D]">{selectedServiceIds.length}</span>{' '}
              {selectedServiceIds.length === 1 ? 'service' : 'services'} selected for your visit
            </p>
            <Link
              to="/book"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#D4AF63] text-[#110F0E] text-xs font-semibold hover:bg-[#E2C27D] transition-colors whitespace-nowrap"
            >
              Proceed to Time Slot
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Services Grid */}
        <div className="mt-10">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-xl bg-white border border-[#C49A45]/20 animate-pulse"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 rounded-xl bg-white border border-[#C49A45]/25 text-center shadow-xs">
              <p className="font-serif text-2xl text-[#110F0E]">No matching services found</p>
              <p className="text-sm text-[#4A433C] mt-1">
                Try clearing your search or choosing another service category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                }}
                className="mt-4 px-5 py-2 rounded-lg bg-[#110F0E] text-[#FAF7F2] text-xs font-semibold"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filtered.map((service) => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
