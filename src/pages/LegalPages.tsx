import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const PolicyShell: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  children,
}) => (
  <div className="py-12 lg:py-20 bg-[#FAF7F2] min-h-[70vh]">
    <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#4A433C] hover:text-[#110F0E]"
      >
        <ArrowLeft className="w-3.5 h-3.5 text-[#A87C2D]" />
        Back to Home
      </Link>
      <div>
        <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
          {subtitle}
        </p>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#110F0E] mt-2">
          {title}
        </h1>
      </div>
      <div className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs p-6 sm:p-9 space-y-5 text-sm text-[#4A433C] leading-relaxed">
        {children}
      </div>
    </div>
  </div>
);

export const PrivacyPolicyPage: React.FC = () => (
  <PolicyShell title="Privacy Policy" subtitle="Shree ji Unisex Salon · Indore">
    <p>
      Shree ji Unisex Salon respects your privacy and collects only the contact and appointment
      details necessary to schedule, confirm, reschedule, or personalize your salon services in
      Indore, Madhya Pradesh.
    </p>
    <p>
      <strong>Information We Collect:</strong> When you book an appointment or submit an inquiry,
      we store your name, mobile number, optional email address, service preferences, and requested
      appointment slot securely in our salon database.
    </p>
    <p>
      <strong>Notifications & Payments:</strong> Mobile numbers and email addresses are used solely
      for appointment confirmations, reminders, and salon communication. Online payments, when
      enabled, are processed securely via Razorpay without storing card credentials on our servers.
    </p>
    <p>
      <strong>Google Maps Integration:</strong> This website integrates Google Maps Platform
      features to display our Indore location and directions. Use of Google Maps features is
      subject to the Google Maps/Google Earth Additional Terms of Service and the Google Privacy
      Policy.
    </p>
  </PolicyShell>
);

export const TermsPage: React.FC = () => (
  <PolicyShell title="Terms & Conditions" subtitle="Shree ji Unisex Salon · Indore">
    <p>
      By booking an appointment or accessing the digital services of Shree ji Unisex Salon,
      Indore, you agree to the following service guidelines.
    </p>
    <p>
      <strong>Consultations & Pricing:</strong> Listed service prices are indicative starting
      figures configured by salon management and may vary based on hair length, density, product
      selection, or bridal customization confirmed during your pre-service consultation.
    </p>
    <p>
      <strong>Punctuality & Slot Buffer:</strong> Please arrive 10 minutes prior to your scheduled
      IST time slot. Late arrivals exceeding 15 minutes may require rescheduling to respect
      subsequent guest appointments.
    </p>
    <p>
      <strong>Right of Service:</strong> Specialists perform hair and chemical treatments only after
      assessing strand and skin suitability to prioritize your long-term hair and skin health.
    </p>
  </PolicyShell>
);

export const CancellationPolicyPage: React.FC = () => (
  <PolicyShell title="Cancellation & Rescheduling Policy" subtitle="Shree ji Unisex Salon · Indore">
    <p>
      We reserve dedicated specialist time and treatment suites for every online reservation. If
      your schedule changes, please manage your booking online using your Booking ID and mobile
      number.
    </p>
    <p>
      <strong>Rescheduling:</strong> Appointments may be rescheduled online to any open slot at
      least 4 hours prior to the reserved IST time without penalty.
    </p>
    <p>
      <strong>Cancellations & Bridal Bookings:</strong> Standard appointments cancelled ahead of
      time are released immediately for other guests. For advance-paid bridal or package bookings,
      refund or credit adjustments follow salon management policy confirmed at booking.
    </p>
  </PolicyShell>
);

export const NotFoundPage: React.FC = () => (
  <div className="py-24 lg:py-32 bg-[#FAF7F2] text-center px-4 min-h-[70vh] flex flex-col items-center justify-center">
    <p className="font-mono text-xs font-semibold text-[#A87C2D] tracking-widest uppercase">404</p>
    <h1 className="font-serif text-4xl sm:text-6xl font-semibold text-[#110F0E] mt-2">
      Page Not Found
    </h1>
    <p className="text-sm text-[#4A433C] mt-3 max-w-md">
      The page you are looking for has moved or does not exist. Explore our salon services or book
      your next appointment in Indore.
    </p>
    <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
      <Link
        to="/"
        className="px-6 py-3 rounded-lg bg-[#110F0E] text-[#FAF7F2] text-xs font-semibold"
      >
        Return Home
      </Link>
      <Link
        to="/book"
        className="px-6 py-3 rounded-lg border border-[#C49A45]/45 text-[#110F0E] text-xs font-semibold hover:bg-[#F5EFE4]"
      >
        Book Appointment
      </Link>
    </div>
  </div>
);
