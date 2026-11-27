import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { LuxuryImage } from '../components/LuxuryImage';
import { formatTime12h } from '../lib/time-ist';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const AboutPage: React.FC = () => {
  const { data } = useSalon();
  const staffList = data?.staff || [];

  return (
    <div className="bg-[#FAF7F2]">
      <section className="py-12 sm:py-16 lg:py-24 border-b border-[#C49A45]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#A87C2D] hover:text-[#0F0E0D] mb-8"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
              About Shree ji Unisex Salon · Indore
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#0F0E0D] mt-3 leading-tight [text-wrap:balance]">
              Where timeless craft meets restorative hospitality.
            </h1>
            <p className="mt-4 sm:mt-5 text-sm sm:text-base text-[#4A433C] leading-relaxed">
              Located in Indore, Madhya Pradesh, Shree ji Unisex Salon brings together precision
              hairstyling, bond-safe hair treatments, bridal & party makeup artistry, clinical
              facials, nail design, and tailored men’s grooming under one refined roof.
            </p>
            <p className="mt-4 text-sm sm:text-base text-[#4A433C] leading-relaxed">
              Our commitment rests on three promises: honest consultations that respect your hair
              and skin health, hospital-grade hygiene across every station, and an atmosphere that
              feels serene from arrival to final mirror reveal.
            </p>
            <div className="mt-8 flex flex-wrap gap-3 sm:gap-4">
              <Link
                to="/book"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-sm font-semibold hover:bg-[#26221E] transition-colors shadow-sm"
              >
                <Calendar className="w-4 h-4 text-[#E2C27D]" />
                Book a Consultation
              </Link>
              <Link
                to="/services"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#C49A45]/45 bg-white text-[#0F0E0D] text-sm font-semibold hover:bg-[#F5EFE4] transition-colors"
              >
                Explore Services
                <ArrowRight className="w-4 h-4 text-[#A87C2D]" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-[#C49A45]/40 shadow-[0_14px_34px_-12px_rgba(168,124,45,0.22)]">
            <LuxuryImage
              src="/src/assets/images/salon_reception_desk_1795798282584.jpg"
              alt="Shree ji Unisex Salon reception desk in Indore"
              className="w-full h-full object-cover brightness-[1.03] contrast-[1.04] saturate-[1.08]"
            />
          </div>
        </div>
      </section>

      {/* Meet Our Stylists & Specialists */}
      <section className="py-14 sm:py-16 lg:py-24 bg-[#F5EFE4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10 sm:mb-12">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
              The Creative Team
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#0F0E0D] mt-2">
              Meet Our Specialists
            </h2>
            <p className="text-sm text-[#4A433C] mt-3">
              Select your preferred specialist while booking an appointment online.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {staffList.map((member) => (
              <article
                key={member.id}
                className="group bg-white rounded-xl border border-[#C49A45]/30 hover:border-[#C49A45]/65 shadow-sm hover:shadow-[0_14px_30px_-10px_rgba(168,124,45,0.2)] transition-all overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] bg-[#F5EFE4] overflow-hidden">
                    <LuxuryImage
                      src={member.photoUrl}
                      alt={member.name}
                      fallbackTitle={member.name}
                      className="w-full h-full object-cover brightness-[1.03] contrast-[1.04] saturate-[1.08] transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-5 sm:p-6">
                    <p className="text-xs font-semibold text-[#A87C2D]">{member.roleTitle}</p>
                    <h3 className="font-serif text-2xl font-semibold text-[#0F0E0D] mt-1">
                      {member.name}
                    </h3>
                    <p className="text-xs text-[#4A433C] mt-2 font-medium">
                      Specialization: {member.specialization}
                    </p>
                    {member.bio && (
                      <p className="text-sm text-[#4A433C] mt-3 leading-relaxed">{member.bio}</p>
                    )}
                  </div>
                </div>

                <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-4 border-t border-[#C49A45]/20 flex items-center justify-between gap-3">
                  <span className="text-xs text-[#4A433C] tabular-nums">
                    {member.workingDays.map((d) => DAY_NAMES[d]).join(', ')} ·{' '}
                    {formatTime12h(member.startTime)}–{formatTime12h(member.endTime)}
                  </span>
                  <Link
                    to={`/book?staff=${member.id}`}
                    className="text-xs font-semibold text-[#A87C2D] hover:text-[#0F0E0D] whitespace-nowrap shrink-0"
                  >
                    Book →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
