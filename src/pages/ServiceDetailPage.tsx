import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Clock } from 'lucide-react';
import { SalonService, StaffMember } from '../types/salon';
import { LuxuryImage } from '../components/LuxuryImage';
import { useSalon } from '../context/SalonContext';

export const ServiceDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { setSelectedServiceIds } = useSalon();
  const [service, setService] = useState<SalonService | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/public/services/${slug}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Service not found.');
        return res.json();
      })
      .then((payload) => {
        setService(payload.service);
        setStaff(payload.staff || []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load service.'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20">
        <div className="h-96 rounded-xl bg-[#F5EFE4] animate-pulse" />
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <h1 className="font-serif text-4xl text-[#110F0E]">Service Not Found</h1>
        <p className="text-sm text-[#4A433C] mt-2">{error || 'This service is currently unavailable.'}</p>
        <Link
          to="/services"
          className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#110F0E] text-[#FAF7F2] text-sm font-semibold"
        >
          Back to All Services
        </Link>
      </div>
    );
  }

  const handleBook = () => {
    setSelectedServiceIds((prev) => (prev.includes(service.id) ? prev : [...prev, service.id]));
    navigate('/book');
  };

  return (
    <div className="py-10 sm:py-14 lg:py-20 bg-[#FAF7F2]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-6 mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#4A433C] hover:text-[#110F0E]"
          >
            <ArrowLeft className="w-4 h-4 text-[#A87C2D]" />
            Back to Home
          </Link>
          <Link
            to="/services"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#A87C2D] hover:text-[#110F0E]"
          >
            All Services
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#C49A45]/35 bg-[#F5EFE4] min-h-[280px] sm:min-h-[360px] shadow-[0_14px_34px_-12px_rgba(168,124,45,0.2)]">
            <LuxuryImage
              src={service.imageUrl}
              alt={service.name}
              className="w-full h-full object-cover brightness-[1.03] contrast-[1.04] saturate-[1.08]"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wide text-[#A87C2D]">
              {service.category} · Shree ji Unisex Salon, Indore
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#110F0E] mt-2 [text-wrap:balance]">
              {service.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-5 sm:gap-6 py-4 border-y border-[#C49A45]/20 text-sm tabular-nums">
              <div className="flex items-center gap-2 text-[#1C1917]">
                <Clock className="w-4 h-4 text-[#A87C2D]" />
                <span>Estimated Duration: {service.durationMinutes} mins</span>
              </div>
              <div className="text-[#110F0E] font-semibold">
                {service.startingPrice !== null
                  ? `Starting ₹${service.startingPrice.toLocaleString('en-IN')}`
                  : 'Price on consultation'}
              </div>
            </div>

            <p className="mt-5 text-base text-[#4A433C] leading-relaxed">
              {service.fullDescription}
            </p>

            {service.highlights && service.highlights.length > 0 && (
              <div className="mt-6 space-y-2.5">
                <h2 className="font-serif text-xl font-semibold text-[#110F0E]">
                  Included in This Ritual
                </h2>
                <ul className="space-y-2">
                  {service.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-[#1C1917]">
                      <CheckCircle2 className="w-4 h-4 text-[#A87C2D] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3.5 sm:gap-4">
              <button
                type="button"
                onClick={handleBook}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#110F0E] text-[#FAF7F2] text-sm font-semibold hover:bg-[#231F1D] transition-colors shadow-sm"
              >
                <Calendar className="w-4 h-4 text-[#E2C27D]" />
                Book This Service
              </button>
              <Link
                to="/contact"
                className="px-6 py-3.5 rounded-lg border border-[#C49A45]/45 text-sm font-semibold text-[#110F0E] hover:bg-[#F5EFE4] transition-colors"
              >
                Ask a Specialist
              </Link>
            </div>
          </div>
        </div>

        {staff.length > 0 && (
          <div className="mt-14 sm:mt-16 pt-10 sm:pt-12 border-t border-[#C49A45]/20">
            <h2 className="font-serif text-2xl font-semibold text-[#110F0E] mb-6">
              Available Salon Specialists
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6">
              {staff.map((st) => (
                <div
                  key={st.id}
                  className="p-5 rounded-xl bg-white border border-[#C49A45]/25 shadow-xs flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-serif text-xl text-[#110F0E]">{st.name}</p>
                    <p className="text-xs text-[#4A433C] mt-0.5">{st.roleTitle}</p>
                  </div>
                  <Link
                    to={`/book?staff=${st.id}`}
                    className="text-xs font-semibold text-[#A87C2D] hover:underline whitespace-nowrap shrink-0"
                  >
                    Book →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
