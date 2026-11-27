import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, MapPin, MessageSquarePlus, Navigation, Phone, Star, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useSalon } from '../context/SalonContext';
import { LuxuryImage } from '../components/LuxuryImage';
import { ServiceCard } from '../components/ServiceCard';
import { GalleryLightbox } from '../components/GalleryLightbox';
import { HorizontalSlider } from '../components/HorizontalSlider';
import { SalonMap } from '../components/SalonMap';
import { formatTime12h } from '../lib/time-ist';

const WHY_CHOOSE_PILLARS = [
  {
    index: '01.',
    title: 'Master Stylists & Makeup Artists',
    detail: 'Dedicated hair architects, colourists, skin aestheticians, and bridal artists trained in contemporary global techniques.',
  },
  {
    index: '02.',
    title: 'Authentic Salon Formulations',
    detail: 'Curated ammonia-conscious hair colours, botanical spa ampoules, and dermatologist-tested skincare actives.',
  },
  {
    index: '03.',
    title: 'Clinical Hygiene Protocols',
    detail: 'Hospital-grade instrument sterilization, single-use disposables, and freshly laundered linens for every guest.',
  },
  {
    index: '04.',
    title: 'Tailored One-on-One Consultations',
    detail: 'Every appointment begins with a texture, undertone, and lifestyle diagnostic before a single shear or brush touches.',
  },
  {
    index: '05.',
    title: 'Modern Salon Sanctuary',
    detail: 'Ergonomic shampoo lounges, micro-mist hair spa steamers, and tranquil private treatment suites in Indore.',
  },
  {
    index: '06.',
    title: 'Unrushed Hospitality',
    detail: 'Punctual slot scheduling with built-in buffer care so your visit feels restorative, calm, and completely unhurried.',
  },
];

export const HomePage: React.FC = () => {
  const { data, loading, error, refreshBootstrap } = useSalon();
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewService, setReviewService] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const services = data?.services || [];
  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ['All', ...unique];
  }, [services]);

  const filteredServices = useMemo(() => {
    if (activeCategory === 'All') return services.slice(0, 8);
    return services.filter((s) => s.category === activeCategory);
  }, [services, activeCategory]);

  const settings = data?.settings;
  const gallery = (data?.gallery || []).slice(0, 8);
  const offers = (data?.offers || []).slice(0, 6);
  const testimonials = data?.testimonials || [];

  const avgRating = useMemo(() => {
    if (testimonials.length === 0) return '5.0';
    const sum = testimonials.reduce((acc, t) => acc + (t.rating || 5), 0);
    return (sum / testimonials.length).toFixed(1);
  }, [testimonials]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewSubmitting(true);
    setReviewFeedback(null);
    try {
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: reviewName,
          serviceTaken: reviewService,
          rating: reviewRating,
          review: reviewText,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Could not submit your review.');
      setReviewName('');
      setReviewService('');
      setReviewRating(5);
      setReviewText('');
      setReviewFormOpen(false);
      setReviewFeedback({
        type: 'success',
        message: 'Thank you! Your guest review has been published.',
      });
      await refreshBootstrap();
    } catch (err) {
      setReviewFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to submit review.',
      });
    } finally {
      setReviewSubmitting(false);
    }
  };

  const directionsUrl = settings
    ? `https://www.google.com/maps/dir/?api=1&destination=${settings.latitude},${settings.longitude}`
    : 'https://www.google.com/maps';

  return (
    <div>
      {/* 1. Full-Screen Black & Gold Luxury Hero Section */}
      <section className="relative min-h-[58vh] sm:min-h-[82vh] lg:min-h-[88vh] flex items-end bg-[#0B0A09] overflow-hidden">
        <div className="absolute inset-0">
          <LuxuryImage
            src="/src/assets/images/hero_black_gold_enhanced_1795792937398.jpg"
            alt="Shree ji Unisex Salon black and gold luxury interior in Indore"
            eager
            darkFallback
            className="w-full h-full object-cover object-[52%_center] sm:object-center brightness-[1.06] contrast-[1.06] saturate-[1.08]"
          />
          <div className="absolute inset-x-0 bottom-0 h-[44%] sm:h-[52%] bg-gradient-to-t from-[#0B0A09]/88 via-[#0B0A09]/35 to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(11,10,9,0.68)_0%,rgba(11,10,9,0.22)_48%,transparent_72%)]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-16 lg:py-22">
          <motion.div
            initial={{ y: 14 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <div className="hidden sm:flex items-center gap-3 mb-4">
              <span className="h-px w-8 sm:w-11 bg-gradient-to-r from-[#F3D89B] to-[#E2C27D]/30 shrink-0" />
              <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#F3D89B] [text-shadow:0_2px_10px_rgba(0,0,0,0.85)]">
                Shree ji Unisex Salon · Indore, Madhya Pradesh
              </p>
            </div>

            <h1 className="font-serif text-[2.2rem] sm:text-6xl lg:text-[4.65rem] font-semibold leading-[1.04] tracking-[-0.01em] [text-wrap:balance] [text-shadow:0_4px_24px_rgba(0,0,0,0.78)]">
              <span className="text-[#FFFFFF]">Your Beauty, </span>
              <span className="italic font-medium bg-gradient-to-r from-[#F7E5BA] via-[#E2C27D] to-[#FAF0D7] bg-clip-text text-transparent [filter:drop-shadow(0_3px_14px_rgba(0,0,0,0.8))]">
                Our Passion.
              </span>
            </h1>

            <p className="hidden sm:block mt-4 sm:mt-5 text-[17px] text-[#FAF7F2]/95 leading-relaxed max-w-xl [text-shadow:0_2px_14px_rgba(0,0,0,0.88)]">
              <span className="font-medium text-[#F5DFAD]">
                {settings?.tagline || 'Experience Luxury. Embrace Your Style.'}
              </span>{' '}
              Precision hair architecture, restorative skin rituals, and bespoke bridal artistry in
              Indore.
            </p>

            <div className="mt-5 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
              <Link
                to="/book"
                className="inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3 sm:py-3.5 rounded-lg bg-[#D4AF63] text-[#0B0A09] text-sm font-semibold hover:bg-[#E5C682] transition-colors whitespace-nowrap shadow-lg shadow-black/35"
              >
                <Calendar className="w-4 h-4" />
                Book an Appointment
              </Link>
              <Link
                to="/services"
                className="hidden sm:inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3.5 rounded-lg border border-[#E2C27D]/60 bg-[#0B0A09]/45 backdrop-blur-[3px] text-[#FFFFFF] text-sm font-medium hover:bg-[#0B0A09]/70 hover:border-[#E2C27D] transition-colors whitespace-nowrap"
              >
                Explore Our Services
                <ArrowRight className="w-4 h-4 text-[#E2C27D]" />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Salon Reception & Welcome Desk */}
      <section className="py-14 sm:py-20 lg:py-24 bg-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 items-stretch">
          <div className="lg:col-span-6 min-h-[260px] sm:min-h-[360px] rounded-xl overflow-hidden border border-[#C49A45]/40 shadow-[0_14px_34px_-12px_rgba(168,124,45,0.22)]">
            <LuxuryImage
              src="/src/assets/images/salon_reception_desk_1795798282584.jpg"
              alt="Shree ji Unisex Salon reception table and welcome concierge in Indore"
              className="w-full h-full object-cover brightness-[1.03] contrast-[1.04] saturate-[1.08]"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
              Salon Reception & Welcome · Indore
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#0F0E0D] mt-2.5 leading-tight [text-wrap:balance]">
              Warm hospitality from the moment you step in.
              <span className="block mt-1 italic font-medium text-[#A87C2D]">
                at Shree ji Unisex Salon.
              </span>
            </h2>
            <p className="mt-3.5 text-sm sm:text-base text-[#4A433C] leading-relaxed">
              At the Shree ji Unisex Salon reception desk, our concierge team welcomes both walk-in
              guests and online bookings with calm, personalized guidance—pairing you with the right
              hair, skin, nail, or bridal specialist without waiting or rush.
            </p>

            {/* Reception Desk Overview Table */}
            <div className="mt-5 rounded-xl bg-white border border-[#C49A45]/30 shadow-xs overflow-hidden">
              <div className="px-4 py-2.5 bg-[#110F0E] text-[#E2C27D] text-xs font-semibold tracking-wider uppercase flex items-center justify-between">
                <span>Salon Reception Desk</span>
                <span className="text-[#FAF7F2]/75 font-normal normal-case tracking-normal">
                  Indore, MP
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-[13px]">
                  <tbody className="divide-y divide-[#C49A45]/20">
                    <tr>
                      <th className="py-2.5 px-3 sm:px-4 font-semibold text-[#0F0E0D] whitespace-nowrap w-[36%]">
                        Guest Check-In
                      </th>
                      <td className="py-2.5 px-3 sm:px-4 text-[#4A433C]">
                        Priority online slot check-in & warm walk-in assistance
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-3 sm:px-4 font-semibold text-[#0F0E0D] whitespace-nowrap">
                        Salon Hours (IST)
                      </th>
                      <td className="py-2.5 px-3 sm:px-4 text-[#4A433C] tabular-nums">
                        {formatTime12h(settings?.openingTime || '10:00')} –{' '}
                        {formatTime12h(settings?.closingTime || '21:00')}
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-3 sm:px-4 font-semibold text-[#0F0E0D] whitespace-nowrap">
                        Consultations
                      </th>
                      <td className="py-2.5 px-3 sm:px-4 text-[#4A433C]">
                        Complimentary hair texture, skin & bridal look guidance
                      </td>
                    </tr>
                    <tr>
                      <th className="py-2.5 px-3 sm:px-4 font-semibold text-[#0F0E0D] whitespace-nowrap">
                        Reception Desk
                      </th>
                      <td className="py-2.5 px-3 sm:px-4 text-[#4A433C] tabular-nums">
                        WhatsApp & Desk: +91 {settings?.whatsappNumber || '6263622745'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#C49A45]/25 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs sm:text-sm text-[#1C1917] tabular-nums">
                <span className="font-semibold text-[#0F0E0D]">16+ Curated Services</span>
                <span className="mx-2 text-[#A87C2D]">·</span>
                <span className="text-[#4A433C]">Unisex Hair, Skin, Bridal & Grooming</span>
              </div>
              <Link
                to="/about"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#A87C2D] hover:text-[#0F0E0D] transition-colors whitespace-nowrap"
              >
                Meet Our Team
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Signature Services Showcase */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#F5EFE4] border-y border-[#C49A45]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-10">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
                Curated Menu
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#0F0E0D] mt-2 [text-wrap:balance]">
                Signature Salon Services
              </h2>
            </div>

            <div className="flex items-center gap-1.5 p-1.5 bg-white border border-[#C49A45]/30 rounded-xl shadow-xs w-full lg:w-auto overflow-x-auto no-scrollbar sm:flex-wrap">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    activeCategory === cat
                      ? 'bg-[#0F0E0D] text-[#E2C27D]'
                      : 'text-[#4A433C] hover:text-[#0F0E0D] hover:bg-[#F5EFE4]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex gap-4 sm:gap-6 overflow-hidden">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="w-[84%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-16px)] shrink-0 h-96 rounded-xl bg-white/80 border border-[#C49A45]/20 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="p-8 rounded-xl bg-white border border-[#C49A45]/25 text-center text-sm text-[#4A433C]">
              {error}
            </div>
          ) : (
            <HorizontalSlider
              itemCount={filteredServices.length}
              ariaLabel="Signature salon services"
              resetKey={activeCategory}
            >
              {filteredServices.map((service) => (
                <div
                  key={service.id}
                  className="w-[84%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-16px)] shrink-0 snap-start flex"
                >
                  <ServiceCard service={service} />
                </div>
              ))}
            </HorizontalSlider>
          )}

          <div className="mt-8 sm:mt-10 text-center">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg border border-[#C49A45]/45 bg-white text-[#0F0E0D] text-sm font-semibold hover:bg-[#0F0E0D] hover:text-[#FAF7F2] hover:border-[#0F0E0D] transition-colors shadow-sm"
            >
              View All {services.length || 16} Salon Services
              <ArrowRight className="w-4 h-4 text-[#A87C2D]" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Why Choose Us (Editorial Obsidian & Gold Slider) */}
      <section className="py-14 sm:py-20 lg:py-24 bg-[#110F0E] text-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8 sm:mb-12">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#E2C27D]">
              The Shree ji Standard
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#FFFFFF] mt-2 [text-wrap:balance]">
              Crafted for confidence, comfort, and lasting radiance.
            </h2>
          </div>

          <HorizontalSlider
            itemCount={WHY_CHOOSE_PILLARS.length}
            ariaLabel="Why choose Shree ji Unisex Salon"
            darkTheme
          >
            {WHY_CHOOSE_PILLARS.map((pillar) => (
              <div
                key={pillar.index}
                className="w-[84%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-16px)] shrink-0 snap-start p-6 sm:p-7 rounded-xl bg-white text-[#0F0E0D] border border-[#D4AF63]/45 hover:border-[#D4AF63] shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)] transition-all flex flex-col gap-3"
              >
                <span className="font-mono text-xs font-semibold text-[#A87C2D] tabular-nums">
                  {pillar.index}
                </span>
                <h3 className="font-serif text-2xl font-semibold text-[#0F0E0D]">{pillar.title}</h3>
                <p className="text-sm text-[#1C1917]/85 leading-relaxed">{pillar.detail}</p>
              </div>
            ))}
          </HorizontalSlider>
        </div>
      </section>

      {/* 5. Our Gallery Preview */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
                Visual Portfolio
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#0F0E0D] mt-2">
                Our Salon & Transformations
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#A87C2D] hover:text-[#0F0E0D] transition-colors whitespace-nowrap"
            >
              Open Full Gallery
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <HorizontalSlider
            itemCount={gallery.length}
            ariaLabel="Our Salon and Transformations gallery"
          >
            {gallery.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="w-[84%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-16px)] shrink-0 snap-start group relative aspect-[4/3] rounded-xl overflow-hidden border border-[#C49A45]/30 hover:border-[#C49A45]/70 text-left bg-[#F5EFE4] shadow-sm hover:shadow-[0_16px_34px_-10px_rgba(168,124,45,0.24)] transition-all"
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
                  <h3 className="font-serif text-xl text-[#FFFFFF] mt-0.5">{item.title}</h3>
                </div>
              </button>
            ))}
          </HorizontalSlider>
        </div>
      </section>

      {/* 6. Special Offers & Packages */}
      {offers.length > 0 && (
        <section className="py-14 sm:py-20 lg:py-24 bg-[#F5EFE4] border-t border-[#C49A45]/25">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
                  Privileges & Packages
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#0F0E0D] mt-2">
                  Seasonal & Bridal Offers
                </h2>
              </div>
              <Link
                to="/offers"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#A87C2D] hover:text-[#0F0E0D] transition-colors whitespace-nowrap"
              >
                All Offers
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <HorizontalSlider
              itemCount={offers.length}
              ariaLabel="Seasonal and Bridal Offers"
            >
              {offers.map((offer) => (
                <article
                  key={offer.id}
                  className="w-[84%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-16px)] shrink-0 snap-start group bg-white rounded-xl border border-[#C49A45]/30 hover:border-[#C49A45]/65 shadow-sm hover:shadow-[0_16px_34px_-10px_rgba(168,124,45,0.22)] transition-all overflow-hidden flex flex-col justify-between"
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
                      <p className="text-xs text-[#A87C2D] font-semibold">
                        {offer.offerType} · {offer.discountLabel}
                      </p>
                      <h3 className="font-serif text-2xl font-semibold text-[#0F0E0D] mt-1.5">
                        {offer.title}
                      </h3>
                      <p className="text-sm text-[#4A433C] mt-2 leading-relaxed">
                        {offer.description}
                      </p>
                    </div>
                  </div>
                  <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-3.5 border-t border-[#C49A45]/20 flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-medium text-[#4A433C]">
                      {offer.promoCode ? `Code: ${offer.promoCode}` : 'Salon Package'}
                    </span>
                    <Link
                      to={`/book?offer=${offer.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold hover:bg-[#26221E] whitespace-nowrap"
                    >
                      Book Offer
                      <ArrowRight className="w-3.5 h-3.5 text-[#E2C27D]" />
                    </Link>
                  </div>
                </article>
              ))}
            </HorizontalSlider>
          </div>
        </section>
      )}

      {/* 7. Guest Reviews */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#FAF7F2] border-t border-[#C49A45]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8 sm:mb-10">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
                Client Stories · Indore
              </p>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-2">
                <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#0F0E0D]">
                  Guest Reviews
                </h2>
                {testimonials.length > 0 && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#110F0E] text-[#FAF7F2] text-xs font-semibold tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#E2C27D] text-[#E2C27D]" />
                    <span>{avgRating}</span>
                    <span className="text-[#E2C27D]/70">·</span>
                    <span className="text-[#FAF7F2]/80">{testimonials.length} Reviews</span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setReviewFormOpen((prev) => !prev);
                setReviewFeedback(null);
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold hover:bg-[#26221E] border border-[#D4AF63]/35 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto shadow-sm"
            >
              {reviewFormOpen ? (
                <>
                  <X className="w-4 h-4 text-[#E2C27D]" />
                  Close Form
                </>
              ) : (
                <>
                  <MessageSquarePlus className="w-4 h-4 text-[#E2C27D]" />
                  Write a Guest Review
                </>
              )}
            </button>
          </div>

          {reviewFeedback && (
            <div
              className={`mb-6 p-4 rounded-xl border text-xs font-medium ${
                reviewFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {reviewFeedback.message}
            </div>
          )}

          {reviewFormOpen && (
            <form
              onSubmit={handleReviewSubmit}
              className="mb-8 bg-white rounded-xl border border-[#C49A45]/45 shadow-[0_12px_30px_-10px_rgba(168,124,45,0.18)] p-5 sm:p-7 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C49A45]/20 pb-3.5">
                <div>
                  <h3 className="font-serif text-2xl font-semibold text-[#0F0E0D]">
                    Share Your Salon Experience
                  </h3>
                  <p className="text-xs text-[#4A433C] mt-0.5">
                    Your honest feedback helps fellow guests in Indore.
                  </p>
                </div>
                <div className="flex items-center gap-1" role="group" aria-label="Select rating">
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setReviewRating(starVal)}
                      aria-label={`Rate ${starVal} stars`}
                      className="p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          starVal <= reviewRating
                            ? 'fill-[#D4AF63] text-[#D4AF63]'
                            : 'text-[#1C1917]/20'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-semibold text-[#0F0E0D] tabular-nums">
                    {reviewRating}/5
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#1C1917] mb-1.5">Your Name *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="e.g., Ananya Sharma"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm focus:outline-none focus:border-[#A87C2D]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1C1917] mb-1.5">
                    Service Taken
                  </label>
                  <select
                    value={reviewService}
                    onChange={(e) => setReviewService(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 bg-white text-sm focus:outline-none focus:border-[#A87C2D]"
                  >
                    <option value="">Select a service (optional)</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1C1917] mb-1.5">
                  Your Review *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={8}
                  maxLength={600}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share how your appointment, stylist care, and results felt..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm focus:outline-none focus:border-[#A87C2D]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setReviewFormOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-[#1C1917]/20 text-xs font-medium text-[#4A433C] hover:text-[#0F0E0D]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-6 py-2.5 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold hover:bg-[#26221E] disabled:opacity-50 shadow-sm"
                >
                  {reviewSubmitting ? 'Publishing...' : 'Publish Review'}
                </button>
              </div>
            </form>
          )}

          {testimonials.length > 0 ? (
            <HorizontalSlider
              itemCount={Math.min(testimonials.length, 12)}
              ariaLabel="Guest reviews"
              autoPlayInterval={3800}
              paused={reviewFormOpen}
            >
              {testimonials.slice(0, 12).map((item) => {
                const initials = item.customerName
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || '')
                  .join('');

                return (
                  <article
                    key={item.id}
                    className="w-[84%] sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-16px)] shrink-0 snap-start bg-white p-6 sm:p-7 rounded-xl border border-[#C49A45]/30 hover:border-[#C49A45]/60 shadow-sm hover:shadow-[0_14px_30px_-10px_rgba(168,124,45,0.16)] transition-all flex flex-col justify-between gap-5"
                  >
                    <div>
                      <div className="flex items-center gap-1 text-[#D4AF63]" aria-label={`${item.rating} out of 5 stars`}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${
                              i < item.rating ? 'fill-[#D4AF63] text-[#D4AF63]' : 'text-[#1C1917]/15'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-4 text-sm text-[#1C1917] leading-relaxed italic">
                        “{item.review}”
                      </p>
                    </div>

                    <div className="flex items-center gap-3 pt-4 border-t border-[#C49A45]/20">
                      {item.photoUrl ? (
                        <div className="w-10 h-10 rounded-full overflow-hidden shrink-0 border border-[#C49A45]/35">
                          <LuxuryImage src={item.photoUrl} alt={item.customerName} />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-full shrink-0 bg-[#110F0E] border border-[#D4AF63]/45 text-[#E2C27D] font-serif text-sm font-semibold flex items-center justify-center">
                          {initials || 'G'}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-semibold text-[#0F0E0D]">{item.customerName}</p>
                        {item.serviceTaken && (
                          <p className="text-xs text-[#A87C2D] font-medium">{item.serviceTaken}</p>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </HorizontalSlider>
          ) : (
            <div className="p-6 sm:p-8 rounded-xl bg-white border border-[#C49A45]/30 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h3 className="font-serif text-2xl text-[#0F0E0D]">
                  Share the First Guest Review
                </h3>
                <p className="text-sm text-[#4A433C] mt-1.5 max-w-xl">
                  Visited Shree ji Unisex Salon in Indore? Share your experience above or book your
                  first ritual today.
                </p>
              </div>
              <Link
                to="/book"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold hover:bg-[#26221E] whitespace-nowrap shrink-0"
              >
                Book Your Experience
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 8. Location & Contact in Indore */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#F5EFE4] border-t border-[#C49A45]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
                Visit Us in Indore
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#0F0E0D] mt-2">
                Location & Salon Hours
              </h2>
            </div>

            <div className="space-y-4 text-sm text-[#1C1917]">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#A87C2D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#0F0E0D]">Salon Address</p>
                  <p className="text-[#4A433C] mt-0.5 leading-relaxed">
                    {settings?.addressLine || 'Indore, Madhya Pradesh, India'}
                    {settings?.pincode ? ` — ${settings.pincode}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#A87C2D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#0F0E0D]">Opening & Closing Hours</p>
                  <p className="text-[#4A433C] mt-0.5 tabular-nums">
                    {formatTime12h(settings?.openingTime || '10:00')} –{' '}
                    {formatTime12h(settings?.closingTime || '21:00')} IST
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#A87C2D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#0F0E0D]">Concierge Desk</p>
                  <a
                    href={`tel:+91${(settings?.phone || settings?.whatsappNumber || '6263622745').replace(/\D/g, '')}`}
                    className="text-[#4A433C] hover:text-[#0F0E0D] tabular-nums"
                  >
                    +91 {settings?.phone || settings?.whatsappNumber || '6263622745'}
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold hover:bg-[#26221E] transition-colors whitespace-nowrap shadow-sm"
              >
                <Navigation className="w-4 h-4 text-[#E2C27D]" />
                Get Directions
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#C49A45]/45 bg-white text-[#0F0E0D] text-xs font-semibold hover:bg-[#FAF7F2] transition-colors whitespace-nowrap"
              >
                Contact & Inquiry
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            {settings && <SalonMap settings={settings} heightClass="h-[300px] sm:h-[360px] lg:h-full min-h-[300px] lg:min-h-[380px]" />}
          </div>
        </div>
      </section>

      <GalleryLightbox
        items={gallery}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
};
