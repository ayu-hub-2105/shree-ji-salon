import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  RefreshCw,
  User,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { Appointment } from '../types/salon';
import { formatTime12h, getTodayIST } from '../lib/time-ist';

interface SlotOption {
  startTime: string;
  endTime: string;
  available: boolean;
  reason?: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const BookAppointmentPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    data,
    selectedServiceIds,
    toggleSelectedService,
    setSelectedServiceIds,
    selectedOfferId,
    setSelectedOfferId,
  } = useSalon();

  const [mode, setMode] = useState<'book' | 'manage'>('book');
  const todayIST = useMemo(() => getTodayIST(), []);

  // Pre-fill staff or offer from URL query params
  const [staffId, setStaffId] = useState<string>(() => searchParams.get('staff') || '');
  useEffect(() => {
    const offerParam = searchParams.get('offer');
    if (offerParam && !Number.isNaN(Number(offerParam))) {
      setSelectedOfferId(Number(offerParam));
    }
  }, [searchParams, setSelectedOfferId]);

  const [appointmentDate, setAppointmentDate] = useState<string>(todayIST);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [slotsClosed, setSlotsClosed] = useState<boolean>(false);
  const [closedReason, setClosedReason] = useState<string | null>(null);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<
    'Pay at Salon' | 'Pay Advance Online' | 'Full Online Payment'
  >('Pay at Salon');

  const [reviewStep, setReviewStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Manage Booking state
  const [lookupCode, setLookupCode] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [managedAppt, setManagedAppt] = useState<Appointment | null>(null);
  const [manageMessage, setManageMessage] = useState<string | null>(null);
  const [manageError, setManageError] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState(todayIST);
  const [rescheduleSlots, setRescheduleSlots] = useState<SlotOption[]>([]);
  const [rescheduleTime, setRescheduleTime] = useState('');

  const services = data?.services || [];
  const staffList = data?.staff || [];
  const offers = data?.offers || [];
  const settings = data?.settings;
  const razorpayConfigured = Boolean(data?.integrations?.razorpayConfigured);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const totalDuration = useMemo(
    () =>
      selectedServices.length > 0
        ? selectedServices.reduce((sum, s) => sum + s.durationMinutes, 0)
        : 45,
    [selectedServices]
  );

  const estimatedTotal = useMemo(
    () => selectedServices.reduce((sum, s) => sum + (s.startingPrice || 0), 0),
    [selectedServices]
  );

  const hasUnpricedServices = useMemo(
    () => selectedServices.some((s) => s.startingPrice === null),
    [selectedServices]
  );

  const fetchAvailability = useCallback(async () => {
    if (!appointmentDate) return;
    setLoadingSlots(true);
    try {
      const qs = new URLSearchParams({
        date: appointmentDate,
        duration: String(totalDuration),
      });
      if (staffId) qs.set('staffId', staffId);
      const res = await fetch(`/api/availability?${qs.toString()}`);
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Could not load slots.');
      setSlots(payload.slots || []);
      setSlotsClosed(Boolean(payload.closed));
      setClosedReason(payload.closedReason || null);
      if (
        selectedTime &&
        !(payload.slots || []).some((s: SlotOption) => s.startTime === selectedTime && s.available)
      ) {
        setSelectedTime('');
      }
    } catch {
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [appointmentDate, totalDuration, staffId, selectedTime]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  const validateBeforeReview = () => {
    setFormError(null);
    if (selectedServices.length === 0) {
      setFormError('Please select at least one salon service.');
      return false;
    }
    if (!appointmentDate || !selectedTime) {
      setFormError('Please select a date and an available time slot.');
      return false;
    }
    if (customerName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return false;
    }
    const digits = customerPhone.replace(/\D/g, '');
    if (digits.length < 10) {
      setFormError('Please enter a valid 10-digit Indian mobile number.');
      return false;
    }
    if (customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setFormError('Please enter a valid email address or leave it blank.');
      return false;
    }
    return true;
  };

  const handleConfirmBooking = async () => {
    if (!validateBeforeReview()) return;
    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          notes: notes.trim(),
          appointmentDate,
          startTime: selectedTime,
          serviceIds: selectedServiceIds,
          staffId: staffId ? Number(staffId) : null,
          offerId: selectedOfferId,
          paymentMethod,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || 'Could not confirm booking.');
      }

      const bookingCode = payload.appointment.bookingCode;

      if (payload.razorpayOrder && paymentMethod !== 'Pay at Salon') {
        const scriptLoaded = await loadRazorpayCheckoutScript();
        if (!scriptLoaded || !window.Razorpay) {
          throw new Error('Unable to load Razorpay payment checkout. Your booking is saved as Pay at Salon.');
        }

        const rzp = new window.Razorpay({
          key: payload.razorpayOrder.keyId,
          amount: payload.razorpayOrder.amount,
          currency: payload.razorpayOrder.currency,
          name: settings?.salonName || 'Shree ji Unisex Salon',
          description: `Appointment ${bookingCode}`,
          order_id: payload.razorpayOrder.orderId,
          prefill: {
            name: customerName.trim(),
            contact: customerPhone.trim(),
            email: customerEmail.trim(),
          },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            await fetch('/api/payments/razorpay-verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                bookingCode,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                amountPaid: Math.round(payload.razorpayOrder.amount / 100),
              }),
            });
            setSelectedServiceIds([]);
            setSelectedOfferId(null);
            navigate(`/booking-confirmation/${bookingCode}`);
          },
          modal: {
            ondismiss: () => {
              setSelectedServiceIds([]);
              setSelectedOfferId(null);
              navigate(`/booking-confirmation/${bookingCode}`);
            },
          },
        });
        rzp.open();
        return;
      }

      setSelectedServiceIds([]);
      setSelectedOfferId(null);
      navigate(`/booking-confirmation/${bookingCode}`, {
        state: { notifications: payload.notifications },
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to book appointment.');
      fetchAvailability();
    } finally {
      setSubmitting(false);
    }
  };

  // Manage Booking handlers
  const handleLookupBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setManageError(null);
    setManageMessage(null);
    try {
      const res = await fetch('/api/appointments/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingCode: lookupCode, customerPhone: lookupPhone }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Booking not found.');
      setManagedAppt(payload.appointment);
      setRescheduleDate(payload.appointment.appointmentDate);
    } catch (err) {
      setManagedAppt(null);
      setManageError(err instanceof Error ? err.message : 'Unable to find booking.');
    }
  };

  useEffect(() => {
    if (!managedAppt || !rescheduleDate) return;
    const qs = new URLSearchParams({
      date: rescheduleDate,
      duration: String(managedAppt.totalDurationMinutes),
    });
    if (managedAppt.staffId) qs.set('staffId', String(managedAppt.staffId));
    fetch(`/api/availability?${qs.toString()}`)
      .then((r) => r.json())
      .then((p) => setRescheduleSlots(p.slots || []))
      .catch(() => setRescheduleSlots([]));
  }, [managedAppt, rescheduleDate]);

  const handleReschedule = async () => {
    if (!managedAppt || !rescheduleTime) return;
    setManageError(null);
    setManageMessage(null);
    const res = await fetch(`/api/appointments/${managedAppt.bookingCode}/reschedule`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerPhone: lookupPhone,
        appointmentDate: rescheduleDate,
        startTime: rescheduleTime,
      }),
    });
    const payload = await res.json();
    if (!res.ok) {
      setManageError(payload.error || 'Unable to reschedule.');
      return;
    }
    setManagedAppt(payload.appointment);
    setManageMessage('Your appointment has been rescheduled.');
  };

  const handleCancelBooking = async () => {
    if (!managedAppt) return;
    setManageError(null);
    setManageMessage(null);
    const res = await fetch(`/api/appointments/${managedAppt.bookingCode}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerPhone: lookupPhone,
        reason: 'Cancelled online by guest',
      }),
    });
    const payload = await res.json();
    if (!res.ok) {
      setManageError(payload.error || 'Unable to cancel booking.');
      return;
    }
    setManagedAppt(payload.appointment);
    setManageMessage('Your appointment has been cancelled.');
  };

  return (
    <div className="py-10 sm:py-14 lg:py-20 bg-[#FAF7F2] min-h-[80vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#4A433C] hover:text-[#110F0E] mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#A87C2D]" />
          Back to Home
        </Link>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8 sm:mb-10">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#A87C2D]">
              Online Reservations · IST (Asia/Kolkata)
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#110F0E] mt-2">
              Book an Appointment
            </h1>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#C49A45]/30 rounded-lg w-fit shadow-xs">
            <button
              type="button"
              onClick={() => setMode('book')}
              className={`px-3.5 sm:px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'book' ? 'bg-[#110F0E] text-[#FAF7F2]' : 'text-[#4A433C] hover:text-[#110F0E]'
              }`}
            >
              New Appointment
            </button>
            <button
              type="button"
              onClick={() => setMode('manage')}
              className={`px-3.5 sm:px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'manage'
                  ? 'bg-[#110F0E] text-[#FAF7F2]'
                  : 'text-[#4A433C] hover:text-[#110F0E]'
              }`}
            >
              Manage / Reschedule
            </button>
          </div>
        </div>

        {mode === 'manage' ? (
          <div className="max-w-2xl bg-white rounded-xl border border-[#C49A45]/25 shadow-sm p-5 sm:p-8 space-y-6">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#110F0E]">
                Find Your Existing Appointment
              </h2>
              <p className="text-sm text-[#4A433C] mt-1">
                Enter your unique Booking ID and the 10-digit mobile number used during booking.
              </p>
            </div>

            <form onSubmit={handleLookupBooking} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Booking ID
                </label>
                <input
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="e.g. SRJ-2611-4821"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold hover:bg-[#292524]"
                >
                  Look Up Booking
                </button>
              </div>
            </form>

            {manageError && (
              <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {manageError}
              </div>
            )}
            {manageMessage && (
              <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {manageMessage}
              </div>
            )}

            {managedAppt && (
              <div className="pt-6 border-t border-[#1C1917]/10 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#A87C2D]">{managedAppt.bookingCode}</p>
                    <h3 className="font-serif text-2xl text-[#110F0E]">{managedAppt.customerName}</h3>
                  </div>
                  <span className="text-xs font-semibold px-3 py-1 rounded bg-[#F5EFE4] border border-[#C49A45]/30 text-[#110F0E]">
                    Status: {managedAppt.status}
                  </span>
                </div>

                <div className="text-sm text-[#4A433C] space-y-1 tabular-nums">
                  <p>
                    Scheduled: <strong className="text-[#1C1917]">{managedAppt.appointmentDate}</strong> at{' '}
                    <strong className="text-[#1C1917]">{formatTime12h(managedAppt.startTime)}</strong> IST
                  </p>
                  <p>
                    Services: {managedAppt.items?.map((i) => i.serviceName).join(', ')} (
                    {managedAppt.totalDurationMinutes} mins)
                  </p>
                </div>

                {!['Cancelled', 'Completed'].includes(managedAppt.status) && (
                  <div className="space-y-4 pt-4 border-t border-[#1C1917]/10">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#4A433C]">
                      Reschedule to Another Slot
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        type="date"
                        min={todayIST}
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        className="px-3.5 py-2 rounded-lg border border-[#1C1917]/20 text-sm tabular-nums"
                      />
                      <select
                        value={rescheduleTime}
                        onChange={(e) => setRescheduleTime(e.target.value)}
                        className="px-3.5 py-2 rounded-lg border border-[#1C1917]/20 text-sm"
                      >
                        <option value="">Select new time slot</option>
                        {rescheduleSlots
                          .filter((s) => s.available)
                          .map((s) => (
                            <option key={s.startTime} value={s.startTime}>
                              {formatTime12h(s.startTime)}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={!rescheduleTime}
                        onClick={handleReschedule}
                        className="px-5 py-2.5 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold disabled:opacity-40"
                      >
                        Confirm Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelBooking}
                        className="px-5 py-2.5 rounded-lg border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50"
                      >
                        Cancel Appointment
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Main Booking Column */}
            <div className="lg:col-span-8 space-y-6 sm:space-y-8">
              {/* Step 1: Select Services */}
              <section className="bg-white rounded-xl border border-[#C49A45]/25 shadow-sm p-5 sm:p-8">
                <div className="flex items-center justify-between gap-4 mb-5">
                  <div>
                    <span className="font-mono text-xs font-semibold text-[#A87C2D]">01.</span>
                    <h2 className="font-serif text-2xl font-semibold text-[#110F0E] inline ml-2">
                      Select Salon Services
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-[#4A433C] tabular-nums shrink-0">
                    {selectedServices.length} selected
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                  {services.map((service) => {
                    const checked = selectedServiceIds.includes(service.id);
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => toggleSelectedService(service.id)}
                        className={`p-4 rounded-lg border text-left transition-colors flex items-start justify-between gap-3 ${
                          checked
                            ? 'bg-[#F5EFE4] border-[#C49A45]'
                            : 'bg-white border-[#1C1917]/15 hover:border-[#C49A45]/60'
                        }`}
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#110F0E]">{service.name}</p>
                          <p className="text-xs text-[#4A433C] mt-1 tabular-nums">
                            {service.category} · {service.durationMinutes} mins ·{' '}
                            {service.startingPrice !== null
                              ? `₹${service.startingPrice.toLocaleString('en-IN')}`
                              : 'On consultation'}
                          </p>
                        </div>
                        <span
                          className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border ${
                            checked
                              ? 'bg-[#110F0E] border-[#110F0E] text-[#D4AF63]'
                              : 'border-[#1C1917]/25'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {offers.length > 0 && (
                  <div className="mt-5 pt-5 border-t border-[#1C1917]/10">
                    <label className="block text-xs font-medium text-[#4A433C] mb-1.5">
                      Apply Package / Offer (Optional)
                    </label>
                    <select
                      value={selectedOfferId || ''}
                      onChange={(e) =>
                        setSelectedOfferId(e.target.value ? Number(e.target.value) : null)
                      }
                      className="w-full sm:w-80 px-3.5 py-2.5 rounded-lg border border-[#1C1917]/15 text-sm bg-white"
                    >
                      <option value="">No package applied</option>
                      {offers.map((offer) => (
                        <option key={offer.id} value={offer.id}>
                          {offer.title} ({offer.discountLabel})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </section>

              {/* Step 2: Date, Stylist & Real-Time Slots */}
              <section className="bg-white rounded-xl border border-[#C49A45]/25 shadow-sm p-5 sm:p-8 space-y-6">
                <div>
                  <span className="font-mono text-xs font-semibold text-[#A87C2D]">02.</span>
                  <h2 className="font-serif text-2xl font-semibold text-[#110F0E] inline ml-2">
                    Choose Date, Stylist & Time Slot
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      Preferred Date (IST)
                    </label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-[#A87C2D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        min={todayIST}
                        value={appointmentDate}
                        onChange={(e) => setAppointmentDate(e.target.value)}
                        className="w-full min-w-0 pl-10 pr-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm tabular-nums bg-white"
                      />
                    </div>
                  </div>

                  {settings?.allowStylistSelection !== false && (
                    <div>
                      <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                        Preferred Stylist (Optional)
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-[#A87C2D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <select
                          value={staffId}
                          onChange={(e) => setStaffId(e.target.value)}
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm bg-white"
                        >
                          <option value="">Any Available Specialist</option>
                          {staffList.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name} — {st.roleTitle}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-medium text-[#1C1917]">
                      Available Time Slots ({totalDuration} mins required)
                    </span>
                    <button
                      type="button"
                      onClick={fetchAvailability}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#A87C2D] hover:underline"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Refresh Slots
                    </button>
                  </div>

                  {loadingSlots ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <div key={n} className="h-10 rounded-lg bg-[#F5EFE4] animate-pulse" />
                      ))}
                    </div>
                  ) : slotsClosed ? (
                    <div className="p-4 rounded-lg bg-[#F5EFE4] border border-[#C49A45]/25 text-sm text-[#1C1917]">
                      {closedReason || 'Salon is unavailable on this date.'}
                    </div>
                  ) : slots.length === 0 ? (
                    <div className="p-4 rounded-lg bg-[#F5EFE4] border border-[#C49A45]/25 text-sm text-[#4A433C]">
                      No slots available for this duration on the selected date. Try an earlier
                      time or another date.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
                      {slots.map((slot) => {
                        const isSelected = selectedTime === slot.startTime;
                        return (
                          <button
                            key={slot.startTime}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setSelectedTime(slot.startTime)}
                            className={`py-2.5 px-2 rounded-lg text-xs font-medium tabular-nums border transition-colors ${
                              !slot.available
                                ? 'bg-[#FAF7F2] border-[#1C1917]/10 text-[#4A433C]/40 line-through cursor-not-allowed'
                                : isSelected
                                ? 'bg-[#110F0E] border-[#110F0E] text-[#FAF7F2] shadow-xs'
                                : 'bg-white border-[#1C1917]/15 text-[#1C1917] hover:border-[#C49A45]'
                            }`}
                          >
                            {formatTime12h(slot.startTime)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              {/* Step 3: Guest Details & Payment */}
              <section className="bg-white rounded-xl border border-[#C49A45]/25 shadow-sm p-5 sm:p-8 space-y-6">
                <div>
                  <span className="font-mono text-xs font-semibold text-[#A87C2D]">03.</span>
                  <h2 className="font-serif text-2xl font-semibold text-[#110F0E] inline ml-2">
                    Your Contact & Payment Preference
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your full name"
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      Mobile Number (WhatsApp / SMS) *
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      required
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="For email confirmation"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      Special Requests or Hair/Skin Notes
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g., Bridal trial, sensitive scalp"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1917]/20 text-sm"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-[#1C1917]/10">
                  <p className="text-xs font-medium text-[#1C1917] mb-3 flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#A87C2D]" />
                    Payment Option
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(razorpayConfigured && estimatedTotal > 0
                      ? (['Pay at Salon', 'Pay Advance Online', 'Full Online Payment'] as const)
                      : (['Pay at Salon'] as const)
                    ).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setPaymentMethod(option)}
                        className={`p-3.5 rounded-lg border text-left transition-colors ${
                          paymentMethod === option
                            ? 'bg-[#F5EFE4] border-[#C49A45] text-[#110F0E]'
                            : 'bg-white border-[#1C1917]/15 text-[#1C1917]'
                        }`}
                      >
                        <p className="text-xs font-semibold">{option}</p>
                        <p className="text-[11px] text-[#4A433C] mt-0.5">
                          {option === 'Pay at Salon'
                            ? 'Settle at salon reception after your service'
                            : option === 'Pay Advance Online'
                            ? `${settings?.advancePaymentPercent || 25}% advance online`
                            : 'Pay full amount online'}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            </div>

            {/* Right Sticky Review & Confirm Summary */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-[#110F0E] border border-[#D4AF63]/30 text-[#FAF7F2] rounded-xl p-6 sm:p-7 space-y-6 shadow-md">
              <div>
                <p className="text-xs text-[#E2C27D] uppercase tracking-[0.14em] font-semibold">
                  Booking Summary
                </p>
                <h2 className="font-serif text-3xl mt-1">Your Salon Visit</h2>
              </div>

              <div className="space-y-3 text-sm border-t border-white/15 pt-4">
                {selectedServices.length === 0 ? (
                  <p className="text-white/65 text-xs">No services selected yet.</p>
                ) : (
                  selectedServices.map((s) => (
                    <div key={s.id} className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-[#FAF7F2]">{s.name}</p>
                        <p className="text-xs text-white/65 tabular-nums">{s.durationMinutes} mins</p>
                      </div>
                      <span className="text-xs font-mono text-[#E2C27D] tabular-nums shrink-0">
                        {s.startingPrice !== null ? `₹${s.startingPrice}` : 'Consultation'}
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2 text-xs text-white/85 border-t border-white/15 pt-4 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-white/65">Date</span>
                  <span>{appointmentDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/65">Time (IST)</span>
                  <span>{selectedTime ? formatTime12h(selectedTime) : 'Not selected'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/65 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#E2C27D]" /> Duration
                  </span>
                  <span>{totalDuration} mins</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-white/10 text-sm font-semibold">
                  <span>Estimated Starting Total</span>
                  <span className="text-[#E2C27D]">
                    {estimatedTotal > 0
                      ? `₹${estimatedTotal.toLocaleString('en-IN')}${hasUnpricedServices ? '+' : ''}`
                      : 'On Consultation'}
                  </span>
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-lg bg-red-950/70 border border-red-400/40 text-xs text-red-200 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {!reviewStep ? (
                <button
                  type="button"
                  onClick={() => {
                    if (validateBeforeReview()) setReviewStep(true);
                  }}
                  className="w-full py-3.5 rounded-lg bg-[#D4AF63] text-[#110F0E] text-sm font-semibold hover:bg-[#E2C27D] transition-colors shadow-sm"
                >
                  Review Booking Details
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-lg bg-white/10 border border-[#D4AF63]/25 text-xs space-y-1 text-white/90">
                    <p className="font-semibold text-[#E2C27D] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Ready to Confirm
                    </p>
                    <p>Guest: {customerName}</p>
                    <p className="tabular-nums">Mobile: {customerPhone}</p>
                    <p>Payment: {paymentMethod}</p>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmBooking}
                    className="w-full py-3.5 rounded-lg bg-[#D4AF63] text-[#110F0E] text-sm font-semibold hover:bg-[#E2C27D] transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {submitting ? 'Confirming Appointment...' : 'Confirm Appointment'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewStep(false)}
                    className="w-full py-2 text-xs text-white/75 hover:text-white"
                  >
                    Edit Details
                  </button>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};
