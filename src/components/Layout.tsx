import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { formatTime12h } from '../lib/time-ist';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data } = useSalon();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  if (isAdminRoute) {
    return <>{children}</>;
  }

  const settings = data?.settings;
  const salonName = settings?.salonName || 'Shree ji Unisex Salon';
  const rawWhatsapp = settings?.whatsappNumber || settings?.phone || '6263622745';
  const whatsappClean = rawWhatsapp.replace(/\D/g, '');
  const whatsappHref =
    whatsappClean.length >= 10
      ? `https://wa.me/${whatsappClean.length === 10 ? `91${whatsappClean}` : whatsappClean}?text=${encodeURIComponent('Hello Shree ji Unisex Salon, I would like to inquire about booking an appointment.')}`
      : `https://wa.me/916263622745?text=${encodeURIComponent(
          `Hello ${salonName}, Indore! I would like to inquire about salon services and appointment booking.`
        )}`;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
      isActive
        ? 'text-[#0F0E0D] border-[#C49A45]'
        : 'text-[#4A433C] border-transparent hover:text-[#0F0E0D] hover:border-[#C49A45]/60'
    }`;

  const scrollToHero = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1C1917] overflow-x-hidden">
      {/* Responsive 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#C49A45]/25 shadow-[0_2px_12px_-4px_rgba(15,14,13,0.06)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 sm:gap-6">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            onClick={scrollToHero}
            className="font-serif text-lg sm:text-2xl font-semibold tracking-tight text-[#0F0E0D] truncate min-w-0"
          >
            {salonName}
          </Link>

          {/* Zone 2: Laptop/Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
            <NavLink to="/" end onClick={scrollToHero} className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/services" className={navLinkClass}>
              Services
            </NavLink>
            <NavLink to="/gallery" className={navLinkClass}>
              Gallery
            </NavLink>
            <NavLink to="/offers" className={navLinkClass}>
              Offers
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              About
            </NavLink>
            <NavLink to="/contact" className={navLinkClass}>
              Contact
            </NavLink>
          </nav>

          {/* Zone 3: Booking CTA + Mobile Menu Button */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/book"
              className="inline-flex items-center justify-center px-3.5 py-2 sm:px-5 sm:py-2.5 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold tracking-wide hover:bg-[#26221E] border border-[#D4AF63]/35 transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              <span className="sm:hidden">Book</span>
              <span className="hidden sm:inline">Book Appointment</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-lg border border-[#C49A45]/35 bg-white text-[#0F0E0D] hover:bg-[#F5EFE4] transition-colors"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#C49A45]/25 bg-[#FAF7F2] px-4 py-4 space-y-1.5 max-h-[calc(100vh-4rem)] overflow-y-auto shadow-lg">
            {[
              { to: '/', label: 'Home' },
              { to: '/services', label: 'Services' },
              { to: '/gallery', label: 'Gallery' },
              { to: '/offers', label: 'Offers & Packages' },
              { to: '/about', label: 'About Us' },
              { to: '/contact', label: 'Contact Us' },
              { to: '/book', label: 'Book an Appointment' },
              { to: '/admin', label: 'Salon Admin Panel' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (item.to === '/') scrollToHero();
                }}
                className={`block px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  location.pathname === item.to
                    ? 'bg-[#0F0E0D] text-[#E2C27D]'
                    : 'text-[#1C1917] hover:bg-[#F5EFE4]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Editorial Luxury Footer */}
      <footer className="bg-[#110F0E] text-[#FAF7F2] border-t border-[#D4AF63]/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
          <div className="space-y-3">
            <h2 className="font-serif text-2xl font-semibold text-[#FAF7F2]">{salonName}</h2>
            <p className="text-sm text-[#FAF7F2]/80 leading-relaxed">
              {settings?.tagline || 'Experience Luxury. Embrace Your Style.'}
            </p>
            <p className="text-xs font-medium text-[#E2C27D]">Indore, Madhya Pradesh, India</p>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="font-serif text-lg text-[#E2C27D] mb-3">Explore</h3>
            <div className="flex flex-col gap-2 text-[#FAF7F2]/80">
              <Link to="/" onClick={scrollToHero} className="hover:text-[#E2C27D] transition-colors">
                Home
              </Link>
              <Link to="/services" className="hover:text-[#E2C27D] transition-colors">
                Our Services
              </Link>
              <Link to="/gallery" className="hover:text-[#E2C27D] transition-colors">
                Transformation Gallery
              </Link>
              <Link to="/offers" className="hover:text-[#E2C27D] transition-colors">
                Offers & Bridal Packages
              </Link>
              <Link to="/about" className="hover:text-[#E2C27D] transition-colors">
                About & Stylists
              </Link>
              <Link to="/book" className="hover:text-[#E2C27D] transition-colors">
                Book / Manage Appointment
              </Link>
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="font-serif text-lg text-[#E2C27D] mb-3">Visit & Hours</h3>
            <p className="text-[#FAF7F2]/80 leading-relaxed">
              {settings?.addressLine || 'Indore, Madhya Pradesh'}
            </p>
            <p className="text-[#FAF7F2]/80 tabular-nums">
              Hours: {formatTime12h(settings?.openingTime || '10:00')} –{' '}
              {formatTime12h(settings?.closingTime || '21:00')} IST
            </p>
            <p className="text-[#FAF7F2]/80 tabular-nums">
              Desk: +91 {settings?.phone || settings?.whatsappNumber || '6263622745'}
            </p>
            {settings?.email && <p className="text-[#FAF7F2]/80 break-all">Email: {settings.email}</p>}
          </div>

          <div className="space-y-2.5 text-sm">
            <h3 className="font-serif text-lg text-[#E2C27D] mb-3">Policies & Admin</h3>
            <div className="flex flex-col gap-2 text-[#FAF7F2]/80">
              <Link to="/privacy-policy" className="hover:text-[#E2C27D] transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms-and-conditions" className="hover:text-[#E2C27D] transition-colors">
                Terms & Conditions
              </Link>
              <Link to="/cancellation-policy" className="hover:text-[#E2C27D] transition-colors">
                Cancellation Policy
              </Link>
              <Link to="/admin" className="hover:text-[#E2C27D] transition-colors font-semibold text-[#FAF7F2]">
                Salon Admin Panel
              </Link>
            </div>
          </div>
        </div>

        <div className="border-t border-[#FAF7F2]/15 py-5 pb-20 sm:pb-6 sm:pr-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#FAF7F2]/65">
          <span>
            © {new Date().getFullYear()} {salonName}, Indore. All rights reserved.
          </span>
          <div className="flex items-center gap-4">
            {settings?.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#E2C27D]"
              >
                Instagram
              </a>
            )}
            {settings?.facebookUrl && (
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#E2C27D]"
              >
                Facebook
              </a>
            )}
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Direct Icon Button (Lower Right - Icon Only) */}
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        title="Chat on WhatsApp"
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 w-14 h-14 rounded-full bg-[#25D366] text-white shadow-[0_8px_24px_rgba(37,211,102,0.4)] hover:bg-[#1ebe5d] hover:scale-105 active:scale-95 transition-all flex items-center justify-center"
      >
        <svg
          viewBox="0 0 24 24"
          className="w-7 h-7 fill-current"
          aria-hidden="true"
        >
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.26-1.38c1.45.79 3.08 1.21 4.78 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.78 14.07c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.91-1.25-4.81-4.18-4.96-4.38-.15-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2.01.89 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.66-.15.27.1 1.7.8 1.99.95.29.15.49.22.56.34.07.12.07.7-.17 1.38z" />
        </svg>
      </a>
    </div>
  );
};
