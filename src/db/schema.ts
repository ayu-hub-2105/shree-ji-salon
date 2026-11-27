import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').default('').notNull(),
  role: text('role').default('customer').notNull(), // 'admin' | 'customer'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const salonSettings = pgTable('salon_settings', {
  id: serial('id').primaryKey(),
  salonName: text('salon_name').default('Shree ji Unisex Salon').notNull(),
  tagline: text('tagline').default('Experience Luxury. Embrace Your Style.').notNull(),
  addressLine: text('address_line')
    .default('Indore, Madhya Pradesh (Configure street address in Admin Settings)')
    .notNull(),
  city: text('city').default('Indore').notNull(),
  state: text('state').default('Madhya Pradesh').notNull(),
  pincode: text('pincode').default('').notNull(),
  latitude: doublePrecision('latitude').default(22.7196).notNull(),
  longitude: doublePrecision('longitude').default(75.8577).notNull(),
  phone: text('phone').default('').notNull(),
  whatsappNumber: text('whatsapp_number').default('').notNull(),
  email: text('email').default('').notNull(),
  instagramUrl: text('instagram_url').default('').notNull(),
  facebookUrl: text('facebook_url').default('').notNull(),
  openingTime: text('opening_time').default('10:00').notNull(), // HH:MM IST
  closingTime: text('closing_time').default('21:00').notNull(), // HH:MM IST
  weeklyHolidays: jsonb('weekly_holidays').$type<number[]>().default([]).notNull(), // 0=Sun..6=Sat
  bufferMinutes: integer('buffer_minutes').default(15).notNull(),
  slotIntervalMinutes: integer('slot_interval_minutes').default(30).notNull(),
  allowStylistSelection: boolean('allow_stylist_selection').default(true).notNull(),
  advancePaymentPercent: integer('advance_payment_percent').default(25).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(), // Hair | Makeup | Skin & Spa | Nails | Grooming
  shortDescription: text('short_description').notNull(),
  fullDescription: text('full_description').notNull(),
  startingPrice: integer('starting_price'), // Nullable: null displays "On Consultation / Admin Configurable"
  durationMinutes: integer('duration_minutes').default(45).notNull(),
  imageUrl: text('image_url').notNull(),
  highlights: jsonb('highlights').$type<string[]>().default([]).notNull(),
  isFeatured: boolean('is_featured').default(false).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const staff = pgTable('staff', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  roleTitle: text('role_title').notNull(),
  specialization: text('specialization').notNull(),
  bio: text('bio').default('').notNull(),
  photoUrl: text('photo_url').default('').notNull(),
  workingDays: jsonb('working_days').$type<number[]>().default([1, 2, 3, 4, 5, 6]).notNull(),
  startTime: text('start_time').default('10:00').notNull(),
  endTime: text('end_time').default('20:30').notNull(),
  isAvailable: boolean('is_available').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const offers = pgTable('offers', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  offerType: text('offer_type').notNull(), // Seasonal | Festival | Bridal | Combo | First-Time
  description: text('description').notNull(),
  discountLabel: text('discount_label').notNull(),
  promoCode: text('promo_code').default('').notNull(),
  validUntil: text('valid_until').default('').notNull(),
  imageUrl: text('image_url').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const appointments = pgTable('appointments', {
  id: serial('id').primaryKey(),
  bookingCode: text('booking_code').notNull().unique(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email').default('').notNull(),
  notes: text('notes').default('').notNull(),
  appointmentDate: text('appointment_date').notNull(), // YYYY-MM-DD (IST)
  startTime: text('start_time').notNull(), // HH:MM (24h IST)
  endTime: text('end_time').notNull(), // HH:MM (24h IST)
  totalDurationMinutes: integer('total_duration_minutes').notNull(),
  estimatedTotal: integer('estimated_total').default(0).notNull(),
  staffId: integer('staff_id').references(() => staff.id, { onDelete: 'set null' }),
  offerId: integer('offer_id').references(() => offers.id, { onDelete: 'set null' }),
  status: text('status').default('Pending').notNull(), // Pending | Confirmed | Completed | Cancelled | No-show
  paymentMethod: text('payment_method').default('Pay at Salon').notNull(),
  paymentStatus: text('payment_status').default('Unpaid').notNull(), // Unpaid | Advance Paid | Paid
  amountPaid: integer('amount_paid').default(0).notNull(),
  razorpayOrderId: text('razorpay_order_id').default('').notNull(),
  razorpayPaymentId: text('razorpay_payment_id').default('').notNull(),
  cancellationReason: text('cancellation_reason').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const appointmentServices = pgTable('appointment_services', {
  id: serial('id').primaryKey(),
  appointmentId: integer('appointment_id')
    .references(() => appointments.id, { onDelete: 'cascade' })
    .notNull(),
  serviceId: integer('service_id')
    .references(() => services.id, { onDelete: 'set null' }),
  serviceName: text('service_name').notNull(),
  priceSnapshot: integer('price_snapshot').default(0).notNull(),
  durationSnapshot: integer('duration_snapshot').default(45).notNull(),
});

export const blockedSlots = pgTable('blocked_slots', {
  id: serial('id').primaryKey(),
  blockDate: text('block_date').notNull(), // YYYY-MM-DD
  isFullDay: boolean('is_full_day').default(false).notNull(),
  startTime: text('start_time'), // HH:MM
  endTime: text('end_time'), // HH:MM
  staffId: integer('staff_id').references(() => staff.id, { onDelete: 'cascade' }),
  reason: text('reason').default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const galleryItems = pgTable('gallery_items', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull(), // Salon Interior | Hair Transformations | Makeup Looks | Hairstyling | Beauty Treatments | Before & After
  caption: text('caption').default('').notNull(),
  imageUrl: text('image_url').notNull(),
  beforeImageUrl: text('before_image_url'),
  isBeforeAfter: boolean('is_before_after').default(false).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  serviceTaken: text('service_taken').default('').notNull(),
  rating: integer('rating').default(5).notNull(),
  review: text('review').notNull(),
  photoUrl: text('photo_url').default('').notNull(),
  isPublished: boolean('is_published').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const inquiries = pgTable('inquiries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').default('').notNull(),
  subject: text('subject').default('General Inquiry').notNull(),
  message: text('message').notNull(),
  status: text('status').default('New').notNull(), // New | Replied | Closed
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const appointmentsRelations = relations(appointments, ({ one, many }) => ({
  staff: one(staff, {
    fields: [appointments.staffId],
    references: [staff.id],
  }),
  offer: one(offers, {
    fields: [appointments.offerId],
    references: [offers.id],
  }),
  items: many(appointmentServices),
}));

export const appointmentServicesRelations = relations(appointmentServices, ({ one }) => ({
  appointment: one(appointments, {
    fields: [appointmentServices.appointmentId],
    references: [appointments.id],
  }),
  service: one(services, {
    fields: [appointmentServices.serviceId],
    references: [services.id],
  }),
}));
