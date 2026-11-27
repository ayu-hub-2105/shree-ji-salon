import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Tag } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { LuxuryImage } from '../components/LuxuryImage';

export const OffersPage: React.FC = () => {
  const { data, setSelectedOfferId } = useSalon();
  const navigate = useNavigate();
  const [filterType, setFilterType] = useState('All');

  const offers = data?.offers || [];
  const offerTypes = useMemo(
    () => ['All', ...Array.from(new Set(offers.map((o) => o.offerType)))],
    [offers]
  );

  const filtered = useMemo(() => {
    if (filterType === 'All') return offers;
    return offers.filter((o) => o.offerType === filterType);
  }, [offers, filterType]);

  const handleBookOffer = (offerId: number) => {
    setSelectedOfferId(offerId);
    navigate(`/book?offer=${offerId}`);
  };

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
            Exclusive Salon Privileges
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#0F0E0D] mt-2">
            Seasonal, Bridal & Combo Packages
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#4A433C] leading-relaxed">
            Explore curated beauty packages, festival privileges, and new-guest consultations at
            Shree ji Unisex Salon, Indore. All offers are maintained directly by our salon team.
          </p>
        </div>

        <div className="mt-8 flex items-center gap-1.5 p-1.5 bg-white border border-[#C49A45]/30 rounded-xl shadow-xs w-full sm:w-fit overflow-x-auto no-scrollbar sm:flex-wrap">
          {offerTypes.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filterType === type
                  ? 'bg-[#0F0E0D] text-[#E2C27D]'
                  : 'text-[#4A433C] hover:text-[#0F0E0D] hover:bg-[#F5EFE4]'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
          {filtered.map((offer) => (
            <article
              key={offer.id}
              className="group bg-white rounded-xl border border-[#C49A45]/30 hover:border-[#C49A45]/65 shadow-sm hover:shadow-[0_16px_34px_-10px_rgba(168,124,45,0.22)] transition-all overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] bg-[#F5EFE4] overflow-hidden">
                  <LuxuryImage
                    src={offer.imageUrl}
                    alt={offer.title}
                    className="w-full h-full object-cover brightness-[1.03] contrast-[1.04] saturate-[1.08] transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 sm:p-6">
                  <p className="text-xs font-semibold text-[#A87C2D]">
                    {offer.offerType} · {offer.discountLabel}
                  </p>
                  <h2 className="font-serif text-2xl font-semibold text-[#0F0E0D] mt-1.5">
                    {offer.title}
                  </h2>
                  <p className="text-sm text-[#4A433C] mt-2.5 leading-relaxed">
                    {offer.description}
                  </p>
                </div>
              </div>

              <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-4 border-t border-[#C49A45]/20 flex items-center justify-between gap-3">
                <div className="text-xs text-[#4A433C] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#A87C2D]" />
                  <span className="font-mono font-medium">{offer.promoCode || 'In-Salon Offer'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleBookOffer(offer.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold hover:bg-[#26221E] transition-colors whitespace-nowrap"
                >
                  Book Package
                  <ArrowRight className="w-3.5 h-3.5 text-[#E2C27D]" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
