import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Ban,
  Calendar,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Plus,
  Scissors,
  Settings,
  Star,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import {
  Appointment,
  BlockedSlot,
  GalleryItem,
  Inquiry,
  SalonOffer,
  SalonService,
  SalonSettings,
  StaffMember,
  Testimonial,
} from '../types/salon';
import { formatTime12h, getTodayIST } from '../lib/time-ist';

type AdminTab =
  | 'overview'
  | 'appointments'
  | 'services'
  | 'staff'
  | 'gallery'
  | 'offers'
  | 'testimonials'
  | 'customers'
  | 'settings';

interface OverviewPayload {
  settings: SalonSettings;
  appointments: Appointment[];
  services: SalonService[];
  staff: StaffMember[];
  gallery: GalleryItem[];
  offers: SalonOffer[];
  testimonials: Testimonial[];
  blockedSlots: BlockedSlot[];
  inquiries: Inquiry[];
}

const IMAGE_PRESETS = [
  { label: 'Hero Black & Gold Studio (Enhanced)', url: '/src/assets/images/hero_black_gold_enhanced_1795792937398.jpg' },
  { label: 'Hero Live Salon Studio', url: '/src/assets/images/hero_salon_live_sanctuary_1795792409672.jpg' },
  { label: 'Hero Salon Sanctuary', url: '/src/assets/images/hero_salon_sanctuary_1795792191988.jpg' },
  { label: 'Reception Desk & Lounge', url: '/src/assets/images/salon_reception_desk_1795798282584.jpg' },
  { label: 'Haircut & Styling', url: '/src/assets/images/service_hair_styling_1795784938906.jpg' },
  { label: 'Hair Spa Treatment', url: '/src/assets/images/service_hair_spa_enhanced_1795792936354.jpg' },
  { label: 'Hair Colour', url: '/src/assets/images/service_hair_colour_1795791017294.jpg' },
  { label: 'Hair Smoothening', url: '/src/assets/images/service_hair_smoothening_1795791016648.jpg' },
  { label: 'Hair Keratin Treatment', url: '/src/assets/images/service_hair_keratin_1795791017286.jpg' },
  { label: 'Hair Rebonding', url: '/src/assets/images/service_hair_rebonding_enhanced_1795792940143.jpg' },
  { label: 'Bridal Makeup', url: '/src/assets/images/service_bridal_makeup_1795784939104.jpg' },
  { label: 'Party Makeup', url: '/src/assets/images/service_party_makeup_1795791018085.jpg' },
  { label: 'Professional Makeup', url: '/src/assets/images/service_pro_makeup_enhanced_1795792938621.jpg' },
  { label: 'Facial & Skin Care', url: '/src/assets/images/service_skincare_facial_enhanced_1795792937211.jpg' },
  { label: 'Skin Cleanup', url: '/src/assets/images/service_skin_cleanup_1795791035433.jpg' },
  { label: 'Manicure & Pedicure', url: '/src/assets/images/service_manicure_nails_1795784939882.jpg' },
  { label: 'Nail Art', url: '/src/assets/images/service_nail_art_1795791035855.jpg' },
  { label: 'Waxing', url: '/src/assets/images/service_waxing_enhanced_1795792941721.jpg' },
  { label: 'Threading', url: '/src/assets/images/service_threading_1795791043224.jpg' },
  { label: 'Mens Grooming', url: '/src/assets/images/service_mens_grooming_enhanced_1795792939127.jpg' },
];

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const AdminDashboardPage: React.FC = () => {
  const { refreshBootstrap } = useSalon();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Appointments filters
  const [apptFilter, setApptFilter] = useState<string>('All');
  const [apptSearch, setApptSearch] = useState('');

  // Service editing
  const [editingService, setEditingService] = useState<Partial<SalonService> | null>(null);

  // Staff editing
  const [editingStaff, setEditingStaff] = useState<Partial<StaffMember> | null>(null);

  // Gallery add form
  const [newGallery, setNewGallery] = useState({
    title: '',
    category: 'Hair Transformations',
    caption: '',
    imageUrl: IMAGE_PRESETS[2].url,
    beforeImageUrl: '',
    isBeforeAfter: false,
  });

  // Offer add/edit
  const [newOffer, setNewOffer] = useState({
    title: '',
    offerType: 'Seasonal',
    description: '',
    discountLabel: '',
    promoCode: '',
    validUntil: '',
    imageUrl: IMAGE_PRESETS[4].url,
  });

  // Testimonial add form
  const [newTestimonial, setNewTestimonial] = useState({
    customerName: '',
    serviceTaken: '',
    rating: 5,
    review: '',
    photoUrl: '',
  });

  // Blocked slot add form
  const [newBlock, setNewBlock] = useState({
    blockDate: getTodayIST(),
    isFullDay: true,
    startTime: '12:00',
    endTime: '14:00',
    staffId: '',
    reason: '',
  });

  // Settings local draft
  const [settingsDraft, setSettingsDraft] = useState<SalonSettings | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchOverview = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/admin/overview');
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Failed to load salon admin panel.');
      setOverview(payload);
      setSettingsDraft(payload.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load salon admin panel.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const adminFetch = async (url: string, options: RequestInit = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(payload.error || 'Request failed.');
    await Promise.all([fetchOverview(), refreshBootstrap()]);
    return payload;
  };

  const todayIST = getTodayIST();
  const appointments = overview?.appointments || [];

  const stats = useMemo(() => {
    const todayBookings = appointments.filter((a) => a.appointmentDate === todayIST);
    const upcomingBookings = appointments.filter(
      (a) => a.appointmentDate >= todayIST && ['Pending', 'Confirmed'].includes(a.status)
    );
    const pendingCount = appointments.filter((a) => a.status === 'Pending').length;
    const paidRevenue = appointments.reduce((sum, a) => sum + (a.amountPaid || 0), 0);
    const estimatedPipeline = appointments
      .filter((a) => !['Cancelled', 'No-show'].includes(a.status))
      .reduce((sum, a) => sum + (a.estimatedTotal || 0), 0);

    // 7-day chart buckets
    const dateCounts: Record<string, number> = {};
    for (const a of appointments) {
      if (a.status !== 'Cancelled') {
        dateCounts[a.appointmentDate] = (dateCounts[a.appointmentDate] || 0) + 1;
      }
    }
    const chartDays = Object.entries(dateCounts)
      .sort(([d1], [d2]) => d1.localeCompare(d2))
      .slice(-7);

    return {
      todayCount: todayBookings.length,
      upcomingCount: upcomingBookings.length,
      pendingCount,
      paidRevenue,
      estimatedPipeline,
      chartDays,
    };
  }, [appointments, todayIST]);

  const filteredAppointments = useMemo(() => {
    const q = apptSearch.trim().toLowerCase();
    return appointments.filter((a) => {
      let filterOk = true;
      if (apptFilter === 'Today') filterOk = a.appointmentDate === todayIST;
      else if (apptFilter === 'Upcoming')
        filterOk = a.appointmentDate >= todayIST && ['Pending', 'Confirmed'].includes(a.status);
      else if (apptFilter !== 'All') filterOk = a.status === apptFilter;

      const searchOk =
        !q ||
        a.bookingCode.toLowerCase().includes(q) ||
        a.customerName.toLowerCase().includes(q) ||
        a.customerPhone.includes(q);
      return filterOk && searchOk;
    });
  }, [appointments, apptFilter, apptSearch, todayIST]);

  const customersDerived = useMemo(() => {
    const map: Record<
      string,
      { name: string; phone: string; email: string; visits: number; spend: number; lastDate: string }
    > = {};
    for (const a of appointments) {
      const key = a.customerPhone;
      if (!map[key]) {
        map[key] = {
          name: a.customerName,
          phone: a.customerPhone,
          email: a.customerEmail,
          visits: 0,
          spend: 0,
          lastDate: a.appointmentDate,
        };
      }
      map[key].visits += 1;
      map[key].spend += a.amountPaid || a.estimatedTotal || 0;
      if (a.appointmentDate > map[key].lastDate) map[key].lastDate = a.appointmentDate;
    }
    return Object.values(map);
  }, [appointments]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center text-sm text-[#4A433C]">
        Loading Salon Admin Panel...
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'appointments', label: 'Appointments', icon: <Calendar className="w-4 h-4" /> },
    { id: 'services', label: 'Services & Pricing', icon: <Scissors className="w-4 h-4" /> },
    { id: 'staff', label: 'Staff & Schedules', icon: <Users className="w-4 h-4" /> },
    { id: 'gallery', label: 'Gallery', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'offers', label: 'Offers & Packages', icon: <Tag className="w-4 h-4" /> },
    { id: 'testimonials', label: 'Testimonials', icon: <Star className="w-4 h-4" /> },
    { id: 'customers', label: 'Guests & Inquiries', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings & Blocks', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService) return;
    try {
      if (editingService.id) {
        await adminFetch(`/api/admin/services/${editingService.id}`, {
          method: 'PATCH',
          body: JSON.stringify(editingService),
        });
        showToast('Service updated.');
      } else {
        await adminFetch('/api/admin/services', {
          method: 'POST',
          body: JSON.stringify(editingService),
        });
        showToast('Service created.');
      }
      setEditingService(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save service.');
    }
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    try {
      if (editingStaff.id) {
        await adminFetch(`/api/admin/staff/${editingStaff.id}`, {
          method: 'PATCH',
          body: JSON.stringify(editingStaff),
        });
        showToast('Stylist profile updated.');
      } else {
        await adminFetch('/api/admin/staff', {
          method: 'POST',
          body: JSON.stringify(editingStaff),
        });
        showToast('Stylist added.');
      }
      setEditingStaff(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save staff.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1917] flex overflow-x-hidden">
      {/* Mobile Drawer Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/55 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#110F0E] border-r border-[#D4AF63]/20 text-[#FAF7F2] flex flex-col justify-between transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
            <span className="font-serif text-xl font-semibold text-[#E2C27D] truncate">
              Salon Admin Panel
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-white/75 hover:text-white"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#D4AF63] text-[#110F0E] font-semibold shadow-xs'
                    : 'text-[#FAF7F2]/80 hover:bg-white/10 hover:text-[#E2C27D]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 text-xs">
          <Link
            to="/"
            className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg border border-[#D4AF63]/30 text-white/90 hover:bg-white/10"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#E2C27D]" />
            Back to Salon Website
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#C49A45]/25 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#C49A45]/35 text-[#110F0E]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-[#4A433C] truncate">
              <span className="hidden sm:inline">Salon Admin Panel</span>
              <span className="hidden sm:inline mx-2">/</span>
              <span className="font-semibold text-[#110F0E]">
                {navItems.find((n) => n.id === tab)?.label}
              </span>
            </div>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg border border-[#C49A45]/35 text-xs font-medium text-[#110F0E] hover:bg-[#F5EFE4] whitespace-nowrap shrink-0"
          >
            View Live Website
            <ExternalLink className="w-3.5 h-3.5 text-[#A87C2D]" />
          </Link>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
          {toast && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
              {toast}
            </div>
          )}
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          {/* TAB: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {[
                  { label: "Today's Bookings", value: stats.todayCount },
                  { label: 'Upcoming Active', value: stats.upcomingCount },
                  { label: 'Pending Confirmations', value: stats.pendingCount },
                  {
                    label: 'Collected Revenue',
                    value: `₹${stats.paidRevenue.toLocaleString('en-IN')}`,
                    sub: `Pipeline ₹${stats.estimatedPipeline.toLocaleString('en-IN')}`,
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs p-5"
                  >
                    <p className="text-xs font-medium text-[#4A433C]">{kpi.label}</p>
                    <p className="font-serif text-3xl font-semibold text-[#110F0E] mt-2 tabular-nums">
                      {kpi.value}
                    </p>
                    {kpi.sub && <p className="text-[11px] font-semibold text-[#A87C2D] mt-1 tabular-nums">{kpi.sub}</p>}
                  </div>
                ))}
              </div>

              {/* Booking Activity Chart + Quick Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-white rounded-xl border border-[#C49A45]/25 shadow-xs p-5 sm:p-6">
                  <h2 className="font-serif text-2xl font-semibold text-[#110F0E] mb-4">
                    Booking Activity by Date
                  </h2>
                  {stats.chartDays.length === 0 ? (
                    <p className="text-sm text-[#4A433C] py-10 text-center">
                      Booking trends will appear here once customers reserve appointments.
                    </p>
                  ) : (
                    <div className="overflow-x-auto pb-1">
                      <div className="flex items-end gap-3 sm:gap-4 h-44 pt-4 min-w-[320px]">
                        {stats.chartDays.map(([dateStr, count]) => {
                          const max = Math.max(...stats.chartDays.map((d) => d[1]), 1);
                          const pct = Math.round((count / max) * 100);
                          return (
                            <div key={dateStr} className="flex-1 min-w-[44px] flex flex-col items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-[#110F0E] tabular-nums">
                                {count}
                              </span>
                              <div className="w-full bg-[#F5EFE4] rounded-t-md h-28 flex items-end overflow-hidden border border-[#C49A45]/20">
                                <div
                                  className="w-full bg-gradient-to-t from-[#110F0E] to-[#A87C2D] rounded-t-md"
                                  style={{ height: `${Math.max(pct, 12)}%` }}
                                />
                              </div>
                              <span className="font-mono text-[10px] text-[#4A433C] tabular-nums">
                                {dateStr.slice(5)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-4 bg-white rounded-xl border border-[#C49A45]/25 shadow-xs p-5 sm:p-6 space-y-4">
                  <h2 className="font-serif text-2xl font-semibold text-[#110F0E]">
                    Salon Quick Stats
                  </h2>
                  <div className="divide-y divide-[#1C1917]/10 text-xs">
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-[#4A433C]">Active Services</span>
                      <span className="font-semibold text-[#110F0E] tabular-nums">
                        {overview?.services.filter((s) => s.isActive).length || 0}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-[#4A433C]">Salon Specialists</span>
                      <span className="font-semibold text-[#110F0E] tabular-nums">
                        {overview?.staff.length || 0}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-[#4A433C]">Active Offers</span>
                      <span className="font-semibold text-[#110F0E] tabular-nums">
                        {overview?.offers.filter((o) => o.isActive).length || 0}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-[#4A433C]">Gallery Photos</span>
                      <span className="font-semibold text-[#110F0E] tabular-nums">
                        {overview?.gallery.length || 0}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-[#4A433C]">Customer Inquiries</span>
                      <span className="font-semibold text-[#110F0E] tabular-nums">
                        {overview?.inquiries.length || 0}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: APPOINTMENTS */}
          {tab === 'appointments' && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap gap-1.5 p-1 bg-white border border-[#1C1917]/10 rounded-lg">
                  {['All', 'Today', 'Upcoming', 'Pending', 'Confirmed', 'Completed', 'Cancelled'].map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setApptFilter(f)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                          apptFilter === f
                            ? 'bg-[#110F0E] text-[#FAF7F2]'
                            : 'text-[#4A433C] hover:text-[#110F0E]'
                        }`}
                      >
                        {f}
                      </button>
                    )
                  )}
                </div>

                <input
                  type="search"
                  value={apptSearch}
                  onChange={(e) => setApptSearch(e.target.value)}
                  placeholder="Search ID, guest, mobile..."
                  className="px-3.5 py-2 rounded-lg bg-white border border-[#1C1917]/15 text-xs w-full md:w-64"
                />
              </div>

              <div className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs overflow-x-auto">
                <table className="w-full min-w-[740px] text-left text-xs">
                  <thead className="bg-[#F5EFE4] text-[#4A433C] border-b border-[#C49A45]/20">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Booking ID</th>
                      <th className="py-3 px-4 font-semibold">Guest</th>
                      <th className="py-3 px-4 font-semibold">Services</th>
                      <th className="py-3 px-4 font-semibold">Date & Time (IST)</th>
                      <th className="py-3 px-4 font-semibold">Assigned Staff</th>
                      <th className="py-3 px-4 font-semibold">Payment</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C1917]/10">
                    {filteredAppointments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-[#4A433C]">
                          No appointments match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredAppointments.map((appt) => (
                        <tr key={appt.id} className="hover:bg-[#FAF7F2]/60">
                          <td className="py-3.5 px-4 font-mono font-medium text-[#110F0E] tabular-nums whitespace-nowrap">
                            {appt.bookingCode}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[#110F0E]">{appt.customerName}</p>
                            <p className="text-[#4A433C] tabular-nums">{appt.customerPhone}</p>
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
                            <p className="text-[#1C1917]">
                              {appt.items?.map((i) => i.serviceName).join(', ')}
                            </p>
                            <p className="text-[#4A433C] tabular-nums">
                              {appt.totalDurationMinutes} mins
                            </p>
                          </td>
                          <td className="py-3.5 px-4 tabular-nums whitespace-nowrap">
                            <p className="font-medium">{appt.appointmentDate}</p>
                            <p className="text-[#4A433C]">{formatTime12h(appt.startTime)}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              value={appt.staffId || ''}
                              onChange={async (e) => {
                                await adminFetch(`/api/admin/appointments/${appt.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({
                                    staffId: e.target.value ? Number(e.target.value) : null,
                                  }),
                                });
                                showToast('Staff assigned.');
                              }}
                              className="px-2 py-1 rounded border border-[#1C1917]/15 bg-white text-xs"
                            >
                              <option value="">Unassigned</option>
                              {overview?.staff.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3.5 px-4 tabular-nums">
                            <p>{appt.paymentMethod}</p>
                            <select
                              value={appt.paymentStatus}
                              onChange={async (e) => {
                                await adminFetch(`/api/admin/appointments/${appt.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ paymentStatus: e.target.value }),
                                });
                                showToast('Payment status updated.');
                              }}
                              className="mt-1 px-2 py-0.5 rounded border border-[#1C1917]/15 bg-white text-[11px]"
                            >
                              <option value="Unpaid">Unpaid</option>
                              <option value="Advance Paid">Advance Paid</option>
                              <option value="Paid">Paid</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4">
                            <select
                              value={appt.status}
                              onChange={async (e) => {
                                await adminFetch(`/api/admin/appointments/${appt.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: e.target.value }),
                                });
                                showToast(`Booking marked ${e.target.value}.`);
                              }}
                              className="px-2.5 py-1.5 rounded border border-[#1C1917]/20 bg-white text-xs font-medium"
                            >
                              {['Pending', 'Confirmed', 'Completed', 'Cancelled', 'No-show'].map(
                                (st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                )
                              )}
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: SERVICES */}
          {tab === 'services' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#110F0E]">
                  Manage Services & Pricing
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setEditingService({
                      name: '',
                      category: 'Hair',
                      shortDescription: '',
                      fullDescription: '',
                      startingPrice: null,
                      durationMinutes: 45,
                      imageUrl: IMAGE_PRESETS[2].url,
                      isActive: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#110F0E] text-[#FAF7F2] text-xs font-semibold shrink-0"
                >
                  <Plus className="w-4 h-4 text-[#E2C27D]" />
                  Add Service
                </button>
              </div>

              {editingService && (
                <form
                  onSubmit={handleSaveService}
                  className="bg-white rounded-xl border border-[#B89550] p-6 space-y-4"
                >
                  <h3 className="font-serif text-2xl font-semibold">
                    {editingService.id ? `Edit: ${editingService.name}` : 'New Salon Service'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div>
                      <label className="block font-medium mb-1">Service Name *</label>
                      <input
                        type="text"
                        required
                        value={editingService.name || ''}
                        onChange={(e) =>
                          setEditingService({ ...editingService, name: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Category *</label>
                      <select
                        value={editingService.category || 'Hair'}
                        onChange={(e) =>
                          setEditingService({ ...editingService, category: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20 bg-white"
                      >
                        {['Hair', 'Makeup', 'Skin & Spa', 'Nails', 'Grooming'].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium mb-1">
                        Starting Price (INR, blank = Consultation)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={editingService.startingPrice ?? ''}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            startingPrice: e.target.value === '' ? null : Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Duration (Minutes) *</label>
                      <input
                        type="number"
                        min={15}
                        step={5}
                        required
                        value={editingService.durationMinutes || 45}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            durationMinutes: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20 tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <label className="block font-medium mb-1">Short Description *</label>
                      <textarea
                        rows={2}
                        required
                        value={editingService.shortDescription || ''}
                        onChange={(e) =>
                          setEditingService({
                            ...editingService,
                            shortDescription: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Service Image Preset / URL</label>
                      <select
                        value={editingService.imageUrl || ''}
                        onChange={(e) =>
                          setEditingService({ ...editingService, imageUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20 bg-white mb-2"
                      >
                        {IMAGE_PRESETS.map((p) => (
                          <option key={p.url} value={p.url}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editingService.imageUrl || ''}
                        onChange={(e) =>
                          setEditingService({ ...editingService, imageUrl: e.target.value })
                        }
                        placeholder="Or paste custom image URL"
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] text-xs font-semibold"
                    >
                      Save Service
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingService(null)}
                      className="px-4 py-2.5 rounded-lg border border-[#1C1917]/20 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead className="bg-[#F5EFE4] text-[#4A433C] border-b border-[#C49A45]/20">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Service</th>
                      <th className="py-3 px-4 font-semibold">Category</th>
                      <th className="py-3 px-4 font-semibold">Duration</th>
                      <th className="py-3 px-4 font-semibold">Starting Price</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C1917]/10">
                    {overview?.services.map((srv) => (
                      <tr key={srv.id}>
                        <td className="py-3 px-4 font-semibold text-[#110F0E]">{srv.name}</td>
                        <td className="py-3 px-4 text-[#4A433C]">{srv.category}</td>
                        <td className="py-3 px-4 tabular-nums">{srv.durationMinutes} mins</td>
                        <td className="py-3 px-4 tabular-nums font-medium">
                          {srv.startingPrice !== null
                            ? `₹${srv.startingPrice.toLocaleString('en-IN')}`
                            : 'On Consultation'}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() =>
                              adminFetch(`/api/admin/services/${srv.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({ isActive: !srv.isActive }),
                              })
                            }
                            className={`text-xs font-medium ${
                              srv.isActive ? 'text-emerald-700' : 'text-[#4A433C]'
                            }`}
                          >
                            {srv.isActive ? 'Active' : 'Hidden'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setEditingService(srv)}
                            className="text-[#A87C2D] font-semibold hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              adminFetch(`/api/admin/services/${srv.id}`, { method: 'DELETE' })
                            }
                            className="text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: STAFF */}
          {tab === 'staff' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#110F0E]">
                  Staff & Stylist Schedules
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setEditingStaff({
                      name: '',
                      roleTitle: '',
                      specialization: '',
                      bio: '',
                      photoUrl: IMAGE_PRESETS[2].url,
                      workingDays: [1, 2, 3, 4, 5, 6],
                      startTime: '10:00',
                      endTime: '20:30',
                      isAvailable: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#110F0E] text-[#FAF7F2] text-xs font-semibold shrink-0"
                >
                  <Plus className="w-4 h-4 text-[#E2C27D]" />
                  Add Stylist
                </button>
              </div>

              {editingStaff && (
                <form
                  onSubmit={handleSaveStaff}
                  className="bg-white rounded-xl border border-[#B89550] p-6 space-y-4 text-xs"
                >
                  <h3 className="font-serif text-2xl font-semibold">
                    {editingStaff.id ? `Edit: ${editingStaff.name}` : 'New Staff Profile'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-medium mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={editingStaff.name || ''}
                        onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Role Title *</label>
                      <input
                        type="text"
                        required
                        value={editingStaff.roleTitle || ''}
                        onChange={(e) =>
                          setEditingStaff({ ...editingStaff, roleTitle: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Specialization *</label>
                      <input
                        type="text"
                        required
                        value={editingStaff.specialization || ''}
                        onChange={(e) =>
                          setEditingStaff({ ...editingStaff, specialization: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-medium mb-1">Shift Start</label>
                      <input
                        type="time"
                        value={editingStaff.startTime || '10:00'}
                        onChange={(e) =>
                          setEditingStaff({ ...editingStaff, startTime: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Shift End</label>
                      <input
                        type="time"
                        value={editingStaff.endTime || '20:30'}
                        onChange={(e) =>
                          setEditingStaff({ ...editingStaff, endTime: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Photo URL</label>
                      <input
                        type="text"
                        value={editingStaff.photoUrl || ''}
                        onChange={(e) =>
                          setEditingStaff({ ...editingStaff, photoUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium mb-1.5">Working Days</label>
                    <div className="flex flex-wrap gap-2">
                      {DAY_LABELS.map((lbl, idx) => {
                        const active = (editingStaff.workingDays || []).includes(idx);
                        return (
                          <button
                            key={lbl}
                            type="button"
                            onClick={() => {
                              const current = editingStaff.workingDays || [];
                              const next = active
                                ? current.filter((d) => d !== idx)
                                : [...current, idx];
                              setEditingStaff({ ...editingStaff, workingDays: next });
                            }}
                            className={`px-3 py-1.5 rounded-md border ${
                              active
                                ? 'bg-[#110F0E] text-[#FAF7F2] border-[#110F0E]'
                                : 'bg-white border-[#1C1917]/20 text-[#4A433C]'
                            }`}
                          >
                            {lbl}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] font-semibold"
                    >
                      Save Stylist
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingStaff(null)}
                      className="px-4 py-2.5 rounded-lg border border-[#1C1917]/20"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {overview?.staff.map((st) => {
                  const assignedCount = appointments.filter(
                    (a) => a.staffId === st.id && ['Pending', 'Confirmed'].includes(a.status)
                  ).length;
                  return (
                    <div
                      key={st.id}
                      className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs p-6 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-serif text-2xl font-semibold text-[#110F0E]">
                            {st.name}
                          </p>
                          <p className="text-xs font-semibold text-[#A87C2D]">{st.roleTitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            adminFetch(`/api/admin/staff/${st.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ isAvailable: !st.isAvailable }),
                            })
                          }
                          className={`text-xs font-medium ${
                            st.isAvailable ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {st.isAvailable ? 'Available' : 'Off Duty'}
                        </button>
                      </div>
                      <p className="text-xs text-[#4A433C]">{st.specialization}</p>
                      <p className="text-xs text-[#1C1917] tabular-nums">
                        Hours: {formatTime12h(st.startTime)} – {formatTime12h(st.endTime)} · Active
                        bookings: {assignedCount}
                      </p>
                      <div className="pt-3 border-t border-[#1C1917]/10 flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() => setEditingStaff(st)}
                          className="text-[#A87C2D] font-semibold hover:underline"
                        >
                          Edit Schedule
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            adminFetch(`/api/admin/staff/${st.id}`, { method: 'DELETE' })
                          }
                          className="text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB: GALLERY */}
          {tab === 'gallery' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl font-semibold text-[#0F0E0D]">Gallery Manager</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminFetch('/api/admin/gallery', {
                    method: 'POST',
                    body: JSON.stringify(newGallery),
                  });
                  setNewGallery({ ...newGallery, title: '', caption: '' });
                  showToast('Gallery image added.');
                }}
                className="bg-white rounded-xl border border-[#1C1917]/10 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Frame title *"
                  value={newGallery.title}
                  onChange={(e) => setNewGallery({ ...newGallery, title: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#1C1917]/20"
                />
                <select
                  value={newGallery.category}
                  onChange={(e) => setNewGallery({ ...newGallery, category: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#1C1917]/20 bg-white"
                >
                  {[
                    'Salon Interior',
                    'Hair Transformations',
                    'Makeup Looks',
                    'Hairstyling',
                    'Beauty Treatments',
                    'Before & After',
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Image URL *"
                  value={newGallery.imageUrl}
                  onChange={(e) => setNewGallery({ ...newGallery, imageUrl: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#1C1917]/20"
                />
                <input
                  type="text"
                  placeholder="Caption (optional)"
                  value={newGallery.caption}
                  onChange={(e) => setNewGallery({ ...newGallery, caption: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#1C1917]/20"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] font-semibold"
                >
                  Add to Gallery
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {overview?.gallery.map((g) => (
                  <div
                    key={g.id}
                    className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs overflow-hidden"
                  >
                    <div className="aspect-[4/3] bg-[#F5EFE4]">
                      <img src={g.imageUrl} alt={g.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-4 flex items-start justify-between gap-2 text-xs">
                      <div>
                        <p className="font-semibold text-[#A87C2D]">{g.category}</p>
                        <p className="font-semibold text-[#110F0E] mt-0.5">{g.title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          adminFetch(`/api/admin/gallery/${g.id}`, { method: 'DELETE' })
                        }
                        aria-label="Delete gallery item"
                        className="text-red-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: OFFERS */}
          {tab === 'offers' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl font-semibold text-[#0F0E0D]">
                Special Offers & Packages
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminFetch('/api/admin/offers', {
                    method: 'POST',
                    body: JSON.stringify(newOffer),
                  });
                  setNewOffer({
                    ...newOffer,
                    title: '',
                    description: '',
                    discountLabel: '',
                    promoCode: '',
                  });
                  showToast('Offer published.');
                }}
                className="bg-white rounded-xl border border-[#1C1917]/10 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Offer title *"
                  value={newOffer.title}
                  onChange={(e) => setNewOffer({ ...newOffer, title: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#1C1917]/20"
                />
                <select
                  value={newOffer.offerType}
                  onChange={(e) => setNewOffer({ ...newOffer, offerType: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#1C1917]/20 bg-white"
                >
                  {['Seasonal', 'Festival', 'Bridal', 'Combo', 'First-Time'].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Privilege label (e.g. 20% Off / Bridal Suite) *"
                  value={newOffer.discountLabel}
                  onChange={(e) => setNewOffer({ ...newOffer, discountLabel: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#1C1917]/20"
                />
                <input
                  type="text"
                  placeholder="Promo Code (optional)"
                  value={newOffer.promoCode}
                  onChange={(e) => setNewOffer({ ...newOffer, promoCode: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-[#1C1917]/20 uppercase"
                />
                <input
                  type="text"
                  required
                  placeholder="Description *"
                  value={newOffer.description}
                  onChange={(e) => setNewOffer({ ...newOffer, description: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#1C1917]/20"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] font-semibold"
                >
                  Create Offer
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {overview?.offers.map((o) => (
                  <div
                    key={o.id}
                    className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs p-5 space-y-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[#A87C2D] font-semibold">
                        {o.offerType} · {o.discountLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          adminFetch(`/api/admin/offers/${o.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ isActive: !o.isActive }),
                          })
                        }
                        className={o.isActive ? 'text-emerald-700 font-semibold' : 'text-[#4A433C]'}
                      >
                        {o.isActive ? 'Active' : 'Paused'}
                      </button>
                    </div>
                    <h3 className="font-serif text-xl text-[#110F0E]">{o.title}</h3>
                    <p className="text-[#4A433C]">{o.description}</p>
                    <div className="pt-2 border-t border-[#1C1917]/10 flex justify-between">
                      <span className="font-mono">{o.promoCode || 'No code'}</span>
                      <button
                        type="button"
                        onClick={() =>
                          adminFetch(`/api/admin/offers/${o.id}`, { method: 'DELETE' })
                        }
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: TESTIMONIALS */}
          {tab === 'testimonials' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl font-semibold text-[#0F0E0D]">
                Customer Testimonials
              </h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminFetch('/api/admin/testimonials', {
                    method: 'POST',
                    body: JSON.stringify(newTestimonial),
                  });
                  setNewTestimonial({
                    customerName: '',
                    serviceTaken: '',
                    rating: 5,
                    review: '',
                    photoUrl: '',
                  });
                  showToast('Testimonial added.');
                }}
                className="bg-white rounded-xl border border-[#1C1917]/10 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Customer full name *"
                  value={newTestimonial.customerName}
                  onChange={(e) =>
                    setNewTestimonial({ ...newTestimonial, customerName: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-[#1C1917]/20"
                />
                <input
                  type="text"
                  placeholder="Service taken (e.g. Bridal Makeup)"
                  value={newTestimonial.serviceTaken}
                  onChange={(e) =>
                    setNewTestimonial({ ...newTestimonial, serviceTaken: e.target.value })
                  }
                  className="px-3 py-2 rounded-lg border border-[#1C1917]/20"
                />
                <select
                  value={newTestimonial.rating}
                  onChange={(e) =>
                    setNewTestimonial({ ...newTestimonial, rating: Number(e.target.value) })
                  }
                  className="px-3 py-2 rounded-lg border border-[#1C1917]/20 bg-white"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Stars
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Verified review quote *"
                  value={newTestimonial.review}
                  onChange={(e) => setNewTestimonial({ ...newTestimonial, review: e.target.value })}
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#1C1917]/20"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] font-semibold"
                >
                  Publish Testimonial
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {overview?.testimonials.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs p-5 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#110F0E]">
                        {t.customerName} · {t.rating}/5 Stars
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          adminFetch(`/api/admin/testimonials/${t.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ isPublished: !t.isPublished }),
                          })
                        }
                        className={t.isPublished ? 'text-emerald-700 font-semibold' : 'text-[#4A433C]'}
                      >
                        {t.isPublished ? 'Published' : 'Hidden'}
                      </button>
                    </div>
                    <p className="text-[#4A433C] italic">“{t.review}”</p>
                    <div className="pt-2 flex justify-between font-semibold text-[#A87C2D]">
                      <span>{t.serviceTaken}</span>
                      <button
                        type="button"
                        onClick={() =>
                          adminFetch(`/api/admin/testimonials/${t.id}`, { method: 'DELETE' })
                        }
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: CUSTOMERS & INQUIRIES */}
          {tab === 'customers' && (
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#110F0E]">
                  Guest Directory
                </h2>
                <div className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead className="bg-[#F5EFE4] text-[#4A433C] border-b border-[#C49A45]/20">
                      <tr>
                        <th className="py-3 px-4">Guest Name</th>
                        <th className="py-3 px-4">Mobile</th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Visits</th>
                        <th className="py-3 px-4">Last Visit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C1917]/10">
                      {customersDerived.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-[#4A433C]">
                            Guest records appear automatically when appointments are booked.
                          </td>
                        </tr>
                      ) : (
                        customersDerived.map((c) => (
                          <tr key={c.phone}>
                            <td className="py-3 px-4 font-semibold">{c.name}</td>
                            <td className="py-3 px-4 tabular-nums">{c.phone}</td>
                            <td className="py-3 px-4 text-[#4A433C]">{c.email || '—'}</td>
                            <td className="py-3 px-4 tabular-nums">{c.visits}</td>
                            <td className="py-3 px-4 tabular-nums">{c.lastDate}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#110F0E]">
                  Contact Inquiries
                </h2>
                <div className="space-y-3">
                  {overview?.inquiries.length === 0 ? (
                    <p className="text-sm text-[#4A433C]">No inquiries submitted yet.</p>
                  ) : (
                    overview?.inquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#110F0E]">
                            {inq.name} · <span className="tabular-nums">{inq.phone}</span>
                          </p>
                          <p className="font-semibold text-[#A87C2D] mt-0.5">{inq.subject}</p>
                          <p className="text-[#4A433C] mt-1">{inq.message}</p>
                        </div>
                        <select
                          value={inq.status}
                          onChange={(e) =>
                            adminFetch(`/api/admin/inquiries/${inq.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: e.target.value }),
                            })
                          }
                          className="px-3 py-1.5 rounded border border-[#1C1917]/20 bg-white shrink-0 w-fit"
                        >
                          <option value="New">New</option>
                          <option value="Replied">Replied</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB: SETTINGS & BLOCKS */}
          {tab === 'settings' && settingsDraft && (
            <div className="space-y-8">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminFetch('/api/admin/settings', {
                    method: 'PUT',
                    body: JSON.stringify(settingsDraft),
                  });
                  showToast('Salon settings saved.');
                }}
                className="bg-white rounded-xl border border-[#1C1917]/10 p-6 sm:p-8 space-y-6 text-xs"
              >
                <h2 className="font-serif text-3xl font-semibold text-[#0F0E0D]">
                  Salon Profile, Indore Location & Booking Rules
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-medium mb-1">Salon Name</label>
                    <input
                      type="text"
                      value={settingsDraft.salonName}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, salonName: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={settingsDraft.phone}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, phone: e.target.value })
                      }
                      placeholder="+91 ..."
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">WhatsApp Number (with 91)</label>
                    <input
                      type="text"
                      value={settingsDraft.whatsappNumber}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                      }
                      placeholder="9198XXXXXXXX"
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-medium mb-1">Indore Street Address</label>
                    <input
                      type="text"
                      value={settingsDraft.addressLine}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, addressLine: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Email</label>
                    <input
                      type="email"
                      value={settingsDraft.email}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, email: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Map Latitude (Indore)</label>
                    <input
                      type="number"
                      step="0.0001"
                      value={settingsDraft.latitude}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, latitude: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Map Longitude (Indore)</label>
                    <input
                      type="number"
                      step="0.0001"
                      value={settingsDraft.longitude}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, longitude: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Instagram URL</label>
                    <input
                      type="text"
                      value={settingsDraft.instagramUrl}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, instagramUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#1C1917]/10">
                  <div>
                    <label className="block font-medium mb-1">Opening Time (IST)</label>
                    <input
                      type="time"
                      value={settingsDraft.openingTime}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, openingTime: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Closing Time (IST)</label>
                    <input
                      type="time"
                      value={settingsDraft.closingTime}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, closingTime: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Buffer Between Bookings (mins)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={settingsDraft.bufferMinutes}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          bufferMinutes: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Advance Payment %</label>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={settingsDraft.advancePaymentPercent}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          advancePaymentPercent: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20 tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block font-medium">Weekly Holidays</label>
                  <div className="flex flex-wrap gap-2">
                    {DAY_LABELS.map((lbl, idx) => {
                      const isHoliday = settingsDraft.weeklyHolidays.includes(idx);
                      return (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => {
                            const next = isHoliday
                              ? settingsDraft.weeklyHolidays.filter((d) => d !== idx)
                              : [...settingsDraft.weeklyHolidays, idx];
                            setSettingsDraft({ ...settingsDraft, weeklyHolidays: next });
                          }}
                          className={`px-3 py-1.5 rounded-md border ${
                            isHoliday
                              ? 'bg-[#110F0E] text-[#FAF7F2] border-[#110F0E]'
                              : 'bg-white border-[#1C1917]/20 text-[#4A433C]'
                          }`}
                        >
                          {lbl}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsDraft.allowStylistSelection}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        allowStylistSelection: e.target.checked,
                      })
                    }
                  />
                  <span>Allow customers to choose a preferred stylist during booking</span>
                </label>

                <div>
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] font-semibold hover:bg-[#292524]"
                  >
                    Save Salon Settings
                  </button>
                </div>
              </form>

              {/* Blocked Dates & Slots Manager */}
              <div className="bg-white rounded-xl border border-[#C49A45]/25 shadow-xs p-5 sm:p-8 space-y-5 text-xs">
                <h3 className="font-serif text-2xl font-semibold text-[#110F0E] flex items-center gap-2">
                  <Ban className="w-5 h-5 text-[#A87C2D]" />
                  Block Specific Dates & Time Slots
                </h3>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await adminFetch('/api/admin/blocked-slots', {
                      method: 'POST',
                      body: JSON.stringify({
                        ...newBlock,
                        staffId: newBlock.staffId ? Number(newBlock.staffId) : null,
                      }),
                    });
                    showToast('Blocked schedule saved.');
                  }}
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
                >
                  <div>
                    <label className="block font-medium mb-1">Date</label>
                    <input
                      type="date"
                      value={newBlock.blockDate}
                      onChange={(e) => setNewBlock({ ...newBlock, blockDate: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Scope</label>
                    <select
                      value={newBlock.staffId}
                      onChange={(e) => setNewBlock({ ...newBlock, staffId: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20 bg-white"
                    >
                      <option value="">Entire Salon</option>
                      {overview?.staff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="inline-flex items-center gap-1.5 mb-2">
                      <input
                        type="checkbox"
                        checked={newBlock.isFullDay}
                        onChange={(e) => setNewBlock({ ...newBlock, isFullDay: e.target.checked })}
                      />
                      Full Day Block
                    </label>
                    {!newBlock.isFullDay && (
                      <div className="flex gap-1">
                        <input
                          type="time"
                          value={newBlock.startTime}
                          onChange={(e) => setNewBlock({ ...newBlock, startTime: e.target.value })}
                          className="w-full px-2 py-1.5 rounded border border-[#1C1917]/20"
                        />
                        <input
                          type="time"
                          value={newBlock.endTime}
                          onChange={(e) => setNewBlock({ ...newBlock, endTime: e.target.value })}
                          className="w-full px-2 py-1.5 rounded border border-[#1C1917]/20"
                        />
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Reason</label>
                    <input
                      type="text"
                      placeholder="Festival / Maintenance"
                      value={newBlock.reason}
                      onChange={(e) => setNewBlock({ ...newBlock, reason: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1917]/20"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-lg bg-[#0F0E0D] text-[#FAF7F2] font-semibold"
                  >
                    Block Slot
                  </button>
                </form>

                <div className="divide-y divide-[#1C1917]/10">
                  {overview?.blockedSlots.map((b) => (
                    <div key={b.id} className="py-2.5 flex items-center justify-between">
                      <span className="tabular-nums">
                        <strong>{b.blockDate}</strong> ·{' '}
                        {b.isFullDay
                          ? 'Full Day'
                          : `${formatTime12h(b.startTime || '')}–${formatTime12h(b.endTime || '')}`}{' '}
                        · {b.reason || 'Unavailable'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          adminFetch(`/api/admin/blocked-slots/${b.id}`, { method: 'DELETE' })
                        }
                        className="text-red-600 hover:underline"
                      >
                        Unblock
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
