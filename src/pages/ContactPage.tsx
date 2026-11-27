import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Clock, Mail, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { SalonMap } from '../components/SalonMap';
import { formatTime12h } from '../lib/time-ist';

export const ContactPage: React.FC = () => {
  const { data } = useSalon();
  const settings = data?.settings;

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Bridal & Appointment Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const directionsUrl = settings
    ? `https://www.google.com/maps/dir/?api=1&destination=${settings.latitude},${settings.longitude}`
    : 'https://www.google.com/maps';

  const whatsappClean = (settings?.whatsappNumber || '6263622745').replace(/\D/g, '');
  const whatsappUrl =
    whatsappClean.length >= 10
      ? `https://wa.me/${whatsappClean.length === 10 ? `91${whatsappClean}` : whatsappClean}`
      : 'https://wa.me/916263622745';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSubmitted(false);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Could not send message.');
      setSubmitted(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-14 lg:py-20 bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#A87C2D] hover:text-[#0F0E0D] mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#A87C2D]">
              Concierge & Location
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#0F0E0D] mt-2">
              Contact Shree ji Unisex Salon
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#4A433C] leading-relaxed">
              Reach out for bridal consultations, group bookings, or personalized service advice in
              Indore.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10">
          <div className="lg:col-span-5 space-y-6 bg-white rounded-xl border border-[#C49A45]/30 shadow-sm p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-[#0F0E0D]">Salon Information</h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#A87C2D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#0F0E0D]">Address</p>
                  <p className="text-[#4A433C] mt-0.5 leading-relaxed">
                    {settings?.addressLine || 'Indore, Madhya Pradesh, India'}
                    {settings?.pincode ? ` — ${settings.pincode}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#A87C2D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#0F0E0D]">Hours (IST)</p>
                  <p className="text-[#4A433C] mt-0.5 tabular-nums">
                    {formatTime12h(settings?.openingTime || '10:00')} –{' '}
                    {formatTime12h(settings?.closingTime || '21:00')}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#A87C2D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#0F0E0D]">Phone & WhatsApp Desk</p>
                  <a
                    href={`tel:+91${(settings?.phone || settings?.whatsappNumber || '6263622745').replace(/\D/g, '')}`}
                    className="text-[#4A433C] hover:text-[#0F0E0D] mt-0.5 inline-block tabular-nums"
                  >
                    +91 {settings?.phone || settings?.whatsappNumber || '6263622745'}
                  </a>
                </div>
              </div>

              {settings?.email && (
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[#A87C2D] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#0F0E0D]">Email</p>
                    <a href={`mailto:${settings.email}`} className="text-[#4A433C] hover:text-[#0F0E0D] mt-0.5 inline-block break-all">
                      {settings.email}
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#C49A45]/20 flex flex-wrap gap-3">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold hover:bg-[#26221E]"
              >
                <Navigation className="w-4 h-4 text-[#E2C27D]" />
                Get Directions
              </a>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#C49A45]/45 text-xs font-semibold text-[#0F0E0D] hover:bg-[#F5EFE4]"
                >
                  <MessageCircle className="w-4 h-4 text-[#25D366]" />
                  WhatsApp Chat
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-xl border border-[#C49A45]/30 shadow-sm p-6 sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-[#0F0E0D] mb-5">
              Send an Inquiry
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1C1917] mb-1.5">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Message *
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm"
                  placeholder="Share your preferred services, event dates, or questions..."
                />
              </div>

              {error && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3 rounded-lg">
                  {error}
                </p>
              )}
              {submitted && (
                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 p-3 rounded-lg">
                  Thank you! Your inquiry has been received by Shree ji Unisex Salon.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold hover:bg-[#292524] disabled:opacity-50"
              >
                {submitting ? 'Sending...' : 'Send Inquiry'}
              </button>
            </form>
          </div>
        </div>

        {settings && <SalonMap settings={settings} heightClass="h-[400px]" />}
      </div>
    </div>
  );
};
