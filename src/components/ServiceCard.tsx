import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { SalonService } from '../types/salon';
import { LuxuryImage } from './LuxuryImage';
import { useSalon } from '../context/SalonContext';

interface ServiceCardProps {
  service: SalonService;
  compact?: boolean;
}

export const ServiceCard: React.FC<ServiceCardProps> = ({ service }) => {
  const navigate = useNavigate();
  const { selectedServiceIds, toggleSelectedService, setSelectedServiceIds } = useSalon();
  const isSelected = selectedServiceIds.includes(service.id);

  const handleBookNow = () => {
    setSelectedServiceIds((prev) => (prev.includes(service.id) ? prev : [...prev, service.id]));
    navigate('/book');
  };

  return (
    <article className="group w-full flex flex-col bg-white border border-[#C49A45]/30 rounded-xl overflow-hidden shadow-[0_4px_20px_-6px_rgba(15,14,13,0.08)] hover:shadow-[0_16px_34px_-10px_rgba(168,124,45,0.22)] hover:border-[#C49A45]/65 transition-all duration-200 hover:-translate-y-0.5">
      <Link to={`/services/${service.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-[#F5EFE4]">
        <LuxuryImage
          src={service.imageUrl}
          alt={`${service.name} at Shree ji Unisex Salon Indore`}
          fallbackTitle={service.name}
          className="w-full h-full object-cover brightness-[1.03] contrast-[1.04] saturate-[1.08] transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#0B0A09]/25 to-transparent opacity-80" />
      </Link>

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4 sm:gap-5">
        <div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#4A433C] tabular-nums">
            <span className="font-semibold text-[#A87C2D]">{service.category}</span>
            <span aria-hidden="true" className="text-[#C49A45]">·</span>
            <span>{service.durationMinutes} mins</span>
            <span aria-hidden="true" className="text-[#C49A45]">·</span>
            <span className="font-medium text-[#1C1917]">
              {service.startingPrice !== null
                ? `Starting ₹${service.startingPrice.toLocaleString('en-IN')}`
                : 'Price on consultation'}
            </span>
          </div>

          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#0F0E0D] mt-2 leading-snug">
            <Link to={`/services/${service.slug}`} className="hover:text-[#A87C2D] transition-colors">
              {service.name}
            </Link>
          </h3>

          <p className="text-sm text-[#4A433C] mt-2 leading-relaxed line-clamp-2">
            {service.shortDescription}
          </p>
        </div>

        <div className="pt-4 border-t border-[#C49A45]/20 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => toggleSelectedService(service.id)}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              isSelected
                ? 'bg-[#F5EFE4] border-[#C49A45] text-[#0F0E0D]'
                : 'border-[#1C1917]/20 text-[#4A433C] hover:text-[#0F0E0D] hover:border-[#C49A45]'
            }`}
          >
            {isSelected && <Check className="w-3.5 h-3.5 text-[#A87C2D]" />}
            {isSelected ? 'Added' : 'Select'}
          </button>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 ml-auto">
            <Link
              to={`/services/${service.slug}`}
              className="text-xs font-semibold text-[#4A433C] hover:text-[#A87C2D] transition-colors whitespace-nowrap"
            >
              Details
            </Link>
            <button
              type="button"
              onClick={handleBookNow}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold hover:bg-[#26221E] transition-colors whitespace-nowrap shadow-sm"
            >
              Book Now
              <ArrowRight className="w-3.5 h-3.5 text-[#E2C27D]" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
