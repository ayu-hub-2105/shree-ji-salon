export interface SalonSettings {
  id: number;
  salonName: string;
  tagline: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  phone: string;
  whatsappNumber: string;
  email: string;
  instagramUrl: string;
  facebookUrl: string;
  openingTime: string;
  closingTime: string;
  weeklyHolidays: number[];
  bufferMinutes: number;
  slotIntervalMinutes: number;
  allowStylistSelection: boolean;
  advancePaymentPercent: number;
}

export interface SalonService {
  id: number;
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  startingPrice: number | null;
  durationMinutes: number;
  imageUrl: string;
  highlights: string[];
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface StaffMember {
  id: number;
  name: string;
  roleTitle: string;
  specialization: string;
  bio: string;
  photoUrl: string;
  workingDays: number[];
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface GalleryItem {
  id: number;
  title: string;
  category: string;
  caption: string;
  imageUrl: string;
  beforeImageUrl: string | null;
  isBeforeAfter: boolean;
  sortOrder: number;
  isActive: boolean;
}

export interface SalonOffer {
  id: number;
  title: string;
  offerType: string;
  description: string;
  discountLabel: string;
  promoCode: string;
  validUntil: string;
  imageUrl: string;
  isActive: boolean;
}

export interface Testimonial {
  id: number;
  customerName: string;
  serviceTaken: string;
  rating: number;
  review: string;
  photoUrl: string;
  isPublished: boolean;
}

export interface AppointmentItem {
  id: number;
  appointmentId: number;
  serviceId: number | null;
  serviceName: string;
  priceSnapshot: number;
  durationSnapshot: number;
}

export interface Appointment {
  id: number;
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  totalDurationMinutes: number;
  estimatedTotal: number;
  staffId: number | null;
  offerId: number | null;
  status: 'Pending' | 'Confirmed' | 'Completed' | 'Cancelled' | 'No-show' | string;
  paymentMethod: string;
  paymentStatus: string;
  amountPaid: number;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  cancellationReason: string;
  createdAt: string;
  items?: AppointmentItem[];
  staff?: StaffMember | null;
}

export interface BlockedSlot {
  id: number;
  blockDate: string;
  isFullDay: boolean;
  startTime: string | null;
  endTime: string | null;
  staffId: number | null;
  reason: string;
}

export interface Inquiry {
  id: number;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface IntegrationsStatus {
  razorpayConfigured: boolean;
  whatsappApiConfigured: boolean;
  emailConfigured: boolean;
  googleMapsConfigured?: boolean;
}

export interface BootstrapData {
  settings: SalonSettings;
  services: SalonService[];
  staff: StaffMember[];
  gallery: GalleryItem[];
  offers: SalonOffer[];
  testimonials: Testimonial[];
  integrations: IntegrationsStatus;
}
