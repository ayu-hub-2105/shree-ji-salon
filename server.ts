import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  appointmentServices,
  appointments,
  blockedSlots,
  galleryItems,
  inquiries,
  offers,
  salonSettings,
  services,
  staff,
  testimonials,
} from './src/db/schema.ts';
import {
  computeAvailability,
  createInquiry,
  getAppointmentByCode,
  getPublicCatalog,
  getSalonSettings,
} from './src/db/queries.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  createRazorpayOrder,
  dispatchBookingNotifications,
  isRazorpayConfigured,
  verifyRazorpaySignature,
} from './src/lib/notifications.ts';
import { formatTime12h, minutesToTime, timeToMinutes } from './src/lib/time-ist.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

function normalizePhone10(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function generateBookingCode(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const rand = crypto.randomInt(1000, 9999);
  return `SRJ-${yy}${mm}-${rand}`;
}

// SEO: robots.txt & dynamic sitemap.xml
app.get('/robots.txt', (req, res) => {
  const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin/login\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', async (req, res) => {
  const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  const staticPaths = [
    '/',
    '/about',
    '/services',
    '/gallery',
    '/offers',
    '/book',
    '/contact',
    '/privacy-policy',
    '/terms-and-conditions',
    '/cancellation-policy',
  ];
  let serviceSlugs: string[] = [];
  try {
    await ensureSeeded();
    const rows = await db
      .select({ slug: services.slug })
      .from(services)
      .where(eq(services.isActive, true));
    serviceSlugs = rows.map((r) => `/services/${r.slug}`);
  } catch {
    serviceSlugs = [];
  }
  const allUrls = [...staticPaths, ...serviceSlugs];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
    .map((p) => `  <url><loc>${baseUrl}${p}</loc><changefreq>weekly</changefreq></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// ========================
// PUBLIC API ROUTES
// ========================

app.get('/api/public/bootstrap', async (_req, res) => {
  try {
    const catalog = await getPublicCatalog();
    res.json({
      ...catalog,
      integrations: {
        razorpayConfigured: isRazorpayConfigured(),
        whatsappApiConfigured: Boolean(
          process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
        ),
        emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load salon data.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/public/services/:slug', async (req, res) => {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(services)
      .where(and(eq(services.slug, req.params.slug), eq(services.isActive, true)))
      .limit(1);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Service not found.' });
    }
    const staffRows = await db.select().from(staff).where(eq(staff.isAvailable, true));
    res.json({ service: rows[0], staff: staffRows });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load service details.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/availability', async (req, res) => {
  try {
    const date = String(req.query.date || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Valid date (YYYY-MM-DD) is required.' });
    }
    const duration = Number(req.query.duration) || 45;
    const staffId = req.query.staffId ? Number(req.query.staffId) : null;
    const availability = await computeAvailability({
      date,
      durationMinutes: duration,
      staffId: staffId && !Number.isNaN(staffId) ? staffId : null,
    });
    res.json(availability);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to check availability.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/appointments', async (req, res) => {
  try {
    await ensureSeeded();
    const {
      customerName,
      customerPhone,
      customerEmail,
      notes,
      appointmentDate,
      startTime,
      serviceIds,
      staffId,
      offerId,
      paymentMethod,
    } = req.body || {};

    if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    const phoneDigits = normalizePhone10(String(customerPhone || ''));
    if (phoneDigits.length !== 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(appointmentDate || ''))) {
      return res.status(400).json({ error: 'Please select a valid appointment date.' });
    }
    if (!/^\d{2}:\d{2}$/.test(String(startTime || ''))) {
      return res.status(400).json({ error: 'Please select a valid appointment time slot.' });
    }
    if (!Array.isArray(serviceIds) || serviceIds.length === 0) {
      return res.status(400).json({ error: 'Please select at least one salon service.' });
    }

    const numericServiceIds = serviceIds.map(Number).filter((id) => !Number.isNaN(id));
    if (numericServiceIds.length === 0) {
      return res.status(400).json({ error: 'Invalid service selection.' });
    }

    const selectedServices = await db
      .select()
      .from(services)
      .where(and(inArray(services.id, numericServiceIds), eq(services.isActive, true)));

    if (selectedServices.length === 0) {
      return res.status(400).json({ error: 'Selected services are no longer available.' });
    }

    const totalDurationMinutes = selectedServices.reduce(
      (sum, s) => sum + (s.durationMinutes || 45),
      0
    );
    const estimatedTotal = selectedServices.reduce((sum, s) => sum + (s.startingPrice || 0), 0);

    const parsedStaffId =
      staffId && !Number.isNaN(Number(staffId)) ? Number(staffId) : null;
    const parsedOfferId =
      offerId && !Number.isNaN(Number(offerId)) ? Number(offerId) : null;

    const chosenMethod = ['Pay at Salon', 'Pay Advance Online', 'Full Online Payment'].includes(
      paymentMethod
    )
      ? paymentMethod
      : 'Pay at Salon';

    if (chosenMethod !== 'Pay at Salon' && !isRazorpayConfigured()) {
      return res.status(400).json({
        error:
          'Online payment via Razorpay requires API configuration. Please select Pay at Salon.',
      });
    }

    const settings = await getSalonSettings();

    // Server-side transactional conflict check + insert
    const created = await db.transaction(async (tx) => {
      const availability = await computeAvailability({
        date: appointmentDate,
        durationMinutes: totalDurationMinutes,
        staffId: parsedStaffId,
      });

      if (availability.closed) {
        throw new Error(availability.closedReason || 'Salon is closed on this date.');
      }

      const matchingSlot = availability.slots.find((s) => s.startTime === startTime);
      if (!matchingSlot || !matchingSlot.available) {
        throw new Error(
          'This time slot is no longer available. Please choose another available time.'
        );
      }

      // Duplicate submission check (same phone, date, startTime in active status)
      const duplicateCheck = await tx
        .select({ id: appointments.id })
        .from(appointments)
        .where(
          and(
            eq(appointments.customerPhone, phoneDigits),
            eq(appointments.appointmentDate, appointmentDate),
            eq(appointments.startTime, startTime),
            inArray(appointments.status, ['Pending', 'Confirmed'])
          )
        )
        .limit(1);

      if (duplicateCheck.length > 0) {
        throw new Error('An appointment for this mobile number and time slot already exists.');
      }

      const endTime = minutesToTime(timeToMinutes(startTime) + totalDurationMinutes);
      let bookingCode = generateBookingCode();
      for (let attempt = 0; attempt < 4; attempt++) {
        const existingCode = await tx
          .select({ id: appointments.id })
          .from(appointments)
          .where(eq(appointments.bookingCode, bookingCode))
          .limit(1);
        if (existingCode.length === 0) break;
        bookingCode = generateBookingCode();
      }

      const [appt] = await tx
        .insert(appointments)
        .values({
          bookingCode,
          customerName: customerName.trim(),
          customerPhone: phoneDigits,
          customerEmail: typeof customerEmail === 'string' ? customerEmail.trim() : '',
          notes: typeof notes === 'string' ? notes.trim() : '',
          appointmentDate,
          startTime,
          endTime,
          totalDurationMinutes,
          estimatedTotal,
          staffId: parsedStaffId,
          offerId: parsedOfferId,
          status: 'Pending',
          paymentMethod: chosenMethod,
          paymentStatus: 'Unpaid',
          amountPaid: 0,
        })
        .returning();

      await tx.insert(appointmentServices).values(
        selectedServices.map((s) => ({
          appointmentId: appt.id,
          serviceId: s.id,
          serviceName: s.name,
          priceSnapshot: s.startingPrice || 0,
          durationSnapshot: s.durationMinutes,
        }))
      );

      return appt;
    });

    let razorpayOrderPayload: {
      orderId: string;
      amount: number;
      currency: string;
      keyId: string;
    } | null = null;

    if (chosenMethod !== 'Pay at Salon' && estimatedTotal > 0 && isRazorpayConfigured()) {
      const chargeRupees =
        chosenMethod === 'Pay Advance Online'
          ? Math.max(100, Math.round((estimatedTotal * (settings.advancePaymentPercent || 25)) / 100))
          : estimatedTotal;
      const { order, keyId } = await createRazorpayOrder(chargeRupees, created.bookingCode);
      await db
        .update(appointments)
        .set({ razorpayOrderId: order.id })
        .where(eq(appointments.id, created.id));
      razorpayOrderPayload = {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId,
      };
    }

    const fullAppt = await getAppointmentByCode(created.bookingCode);
    const servicesText = selectedServices.map((s) => s.name).join(', ');
    const notifications = await dispatchBookingNotifications({
      salonWhatsappNumber: settings.whatsappNumber,
      bookingCode: created.bookingCode,
      customerName: created.customerName,
      customerPhone: created.customerPhone,
      customerEmail: created.customerEmail,
      date: created.appointmentDate,
      timeLabel: formatTime12h(created.startTime),
      servicesText,
      status: created.status,
    });

    res.status(201).json({
      appointment: fullAppt,
      razorpayOrder: razorpayOrderPayload,
      notifications,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to complete booking.';
    res.status(400).json({ error: message });
  }
});

app.post('/api/payments/razorpay-verify', async (req, res) => {
  try {
    const { bookingCode, razorpayOrderId, razorpayPaymentId, razorpaySignature, amountPaid } =
      req.body || {};
    if (!bookingCode || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ error: 'Missing Razorpay verification fields.' });
    }
    const valid = verifyRazorpaySignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });
    if (!valid) {
      return res.status(400).json({ error: 'Payment signature verification failed.' });
    }

    const existing = await getAppointmentByCode(bookingCode);
    if (!existing) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const paymentStatus =
      existing.paymentMethod === 'Pay Advance Online' ? 'Advance Paid' : 'Paid';

    await db
      .update(appointments)
      .set({
        paymentStatus,
        amountPaid: Number(amountPaid) || existing.estimatedTotal,
        razorpayPaymentId,
        status: 'Confirmed',
        updatedAt: new Date(),
      })
      .where(eq(appointments.id, existing.id));

    const updated = await getAppointmentByCode(bookingCode);
    res.json({ appointment: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Payment verification failed.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/appointments/:bookingCode', async (req, res) => {
  try {
    const appt = await getAppointmentByCode(req.params.bookingCode.trim().toUpperCase());
    if (!appt) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    const settings = await getSalonSettings();
    res.json({
      appointment: appt,
      settings: {
        salonName: settings.salonName,
        addressLine: settings.addressLine,
        phone: settings.phone,
        whatsappNumber: settings.whatsappNumber,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch booking.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/appointments/lookup', async (req, res) => {
  try {
    const code = String(req.body?.bookingCode || '').trim().toUpperCase();
    const phone = normalizePhone10(String(req.body?.customerPhone || ''));
    if (!code || phone.length !== 10) {
      return res.status(400).json({ error: 'Enter your Booking ID and 10-digit mobile number.' });
    }
    const appt = await getAppointmentByCode(code);
    if (!appt || normalizePhone10(appt.customerPhone) !== phone) {
      return res.status(404).json({ error: 'No matching appointment found for these details.' });
    }
    res.json({ appointment: appt });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Lookup failed.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/appointments/:bookingCode/cancel', async (req, res) => {
  try {
    const code = req.params.bookingCode.trim().toUpperCase();
    const phone = normalizePhone10(String(req.body?.customerPhone || ''));
    const reason = String(req.body?.reason || 'Cancelled by guest').trim();

    const appt = await getAppointmentByCode(code);
    if (!appt || normalizePhone10(appt.customerPhone) !== phone) {
      return res.status(404).json({ error: 'Booking not found or mobile number does not match.' });
    }
    if (['Completed', 'Cancelled'].includes(appt.status)) {
      return res.status(400).json({ error: `Appointment is already ${appt.status}.` });
    }

    await db
      .update(appointments)
      .set({ status: 'Cancelled', cancellationReason: reason, updatedAt: new Date() })
      .where(eq(appointments.id, appt.id));

    const updated = await getAppointmentByCode(code);
    res.json({ appointment: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to cancel booking.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/appointments/:bookingCode/reschedule', async (req, res) => {
  try {
    const code = req.params.bookingCode.trim().toUpperCase();
    const phone = normalizePhone10(String(req.body?.customerPhone || ''));
    const newDate = String(req.body?.appointmentDate || '').trim();
    const newStartTime = String(req.body?.startTime || '').trim();

    const appt = await getAppointmentByCode(code);
    if (!appt || normalizePhone10(appt.customerPhone) !== phone) {
      return res.status(404).json({ error: 'Booking not found or mobile number does not match.' });
    }
    if (['Completed', 'Cancelled'].includes(appt.status)) {
      return res.status(400).json({ error: `Cannot reschedule a ${appt.status} appointment.` });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || !/^\d{2}:\d{2}$/.test(newStartTime)) {
      return res.status(400).json({ error: 'Please select a valid new date and time slot.' });
    }

    const availability = await computeAvailability({
      date: newDate,
      durationMinutes: appt.totalDurationMinutes,
      staffId: appt.staffId,
    });
    if (availability.closed) {
      return res.status(400).json({ error: availability.closedReason || 'Salon closed on date.' });
    }
    const slot = availability.slots.find((s) => s.startTime === newStartTime);
    if (!slot || !slot.available) {
      return res.status(400).json({ error: 'Requested time slot is unavailable.' });
    }

    const newEndTime = minutesToTime(timeToMinutes(newStartTime) + appt.totalDurationMinutes);
    await db
      .update(appointments)
      .set({
        appointmentDate: newDate,
        startTime: newStartTime,
        endTime: newEndTime,
        status: 'Pending',
        updatedAt: new Date(),
      })
      .where(eq(appointments.id, appt.id));

    const updated = await getAppointmentByCode(code);
    res.json({ appointment: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to reschedule booking.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/inquiries', async (req, res) => {
  try {
    const { name, phone, email, subject, message } = req.body || {};
    if (!name || !phone || !message) {
      return res.status(400).json({ error: 'Name, mobile number, and message are required.' });
    }
    const saved = await createInquiry({
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: email ? String(email).trim() : '',
      subject: subject ? String(subject).trim() : 'General Inquiry',
      message: String(message).trim(),
    });
    res.status(201).json({ inquiry: saved });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to submit inquiry.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/testimonials', async (req, res) => {
  try {
    const { customerName, serviceTaken, rating, review } = req.body || {};
    const cleanName = String(customerName || '').trim();
    const cleanReview = String(review || '').trim();
    const cleanService = String(serviceTaken || '').trim();
    const numericRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));

    if (cleanName.length < 2 || cleanName.length > 80) {
      return res.status(400).json({ error: 'Please enter your name (2–80 characters).' });
    }
    if (cleanReview.length < 8 || cleanReview.length > 600) {
      return res.status(400).json({ error: 'Please write a brief review (8–600 characters).' });
    }

    const [created] = await db
      .insert(testimonials)
      .values({
        customerName: cleanName,
        serviceTaken: cleanService.slice(0, 100),
        rating: numericRating,
        review: cleanReview,
        photoUrl: '',
        isPublished: true,
      })
      .returning();

    res.status(201).json({ testimonial: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to submit review.';
    res.status(500).json({ error: message });
  }
});

// ========================
// SALON ADMIN PANEL API ROUTES (Direct Access)
// ========================

app.get('/api/admin/me', (_req, res) => {
  res.json({ user: { id: 1, name: 'Salon Admin', role: 'admin' } });
});

app.get('/api/admin/overview', async (_req, res) => {
  try {
    await ensureSeeded();
    const [
      settingsRows,
      allAppointments,
      allItems,
      allServices,
      allStaff,
      allGallery,
      allOffers,
      allTestimonials,
      allBlocked,
      allInquiries,
    ] = await Promise.all([
      db.select().from(salonSettings).limit(1),
      db.select().from(appointments).orderBy(desc(appointments.appointmentDate), asc(appointments.startTime)),
      db.select().from(appointmentServices),
      db.select().from(services).orderBy(asc(services.sortOrder), asc(services.id)),
      db.select().from(staff).orderBy(asc(staff.id)),
      db.select().from(galleryItems).orderBy(asc(galleryItems.sortOrder), asc(galleryItems.id)),
      db.select().from(offers).orderBy(desc(offers.id)),
      db.select().from(testimonials).orderBy(desc(testimonials.id)),
      db.select().from(blockedSlots).orderBy(asc(blockedSlots.blockDate)),
      db.select().from(inquiries).orderBy(desc(inquiries.createdAt)),
    ]);

    const itemsByAppt = new Map<number, typeof allItems>();
    for (const item of allItems) {
      const list = itemsByAppt.get(item.appointmentId) || [];
      list.push(item);
      itemsByAppt.set(item.appointmentId, list);
    }

    const enrichedAppointments = allAppointments.map((a) => ({
      ...a,
      items: itemsByAppt.get(a.id) || [],
    }));

    res.json({
      settings: settingsRows[0],
      appointments: enrichedAppointments,
      services: allServices,
      staff: allStaff,
      gallery: allGallery,
      offers: allOffers,
      testimonials: allTestimonials,
      blockedSlots: allBlocked,
      inquiries: allInquiries,
      integrations: {
        razorpayConfigured: isRazorpayConfigured(),
        whatsappApiConfigured: Boolean(
          process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
        ),
        emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM),
        googleMapsConfigured: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY),
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to load admin overview.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/admin/appointments/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) return res.status(400).json({ error: 'Invalid appointment ID.' });

    const existingRows = await db.select().from(appointments).where(eq(appointments.id, id)).limit(1);
    if (existingRows.length === 0) return res.status(404).json({ error: 'Appointment not found.' });
    const existing = existingRows[0];

    const {
      status,
      staffId,
      appointmentDate,
      startTime,
      paymentStatus,
      amountPaid,
      cancellationReason,
    } = req.body || {};

    const nextDate = appointmentDate || existing.appointmentDate;
    const nextStart = startTime || existing.startTime;
    const nextEnd =
      startTime && startTime !== existing.startTime
        ? minutesToTime(timeToMinutes(startTime) + existing.totalDurationMinutes)
        : existing.endTime;

    const [updated] = await db
      .update(appointments)
      .set({
        status: status || existing.status,
        staffId: staffId === undefined ? existing.staffId : staffId ? Number(staffId) : null,
        appointmentDate: nextDate,
        startTime: nextStart,
        endTime: nextEnd,
        paymentStatus: paymentStatus || existing.paymentStatus,
        amountPaid: amountPaid !== undefined ? Number(amountPaid) : existing.amountPaid,
        cancellationReason:
          cancellationReason !== undefined ? String(cancellationReason) : existing.cancellationReason,
        updatedAt: new Date(),
      })
      .where(eq(appointments.id, id))
      .returning();

    res.json({ appointment: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update appointment.';
    res.status(500).json({ error: message });
  }
});

// Admin Services CRUD
app.post('/api/admin/services', async (req, res) => {
  try {
    const {
      name,
      category,
      shortDescription,
      fullDescription,
      startingPrice,
      durationMinutes,
      imageUrl,
      highlights,
      isFeatured,
      isActive,
      sortOrder,
    } = req.body || {};

    if (!name || !category || !shortDescription) {
      return res.status(400).json({ error: 'Name, category, and short description are required.' });
    }
    const baseSlug = slugify(String(name)) || `service-${Date.now()}`;
    const [created] = await db
      .insert(services)
      .values({
        slug: `${baseSlug}-${crypto.randomInt(100, 999)}`,
        name: String(name).trim(),
        category: String(category).trim(),
        shortDescription: String(shortDescription).trim(),
        fullDescription: String(fullDescription || shortDescription).trim(),
        startingPrice:
          startingPrice === '' || startingPrice === null || startingPrice === undefined
            ? null
            : Number(startingPrice),
        durationMinutes: Math.max(15, Number(durationMinutes) || 45),
        imageUrl:
          String(imageUrl || '').trim() ||
          '/src/assets/images/service_hair_styling_1795784938906.jpg',
        highlights: Array.isArray(highlights) ? highlights : [],
        isFeatured: Boolean(isFeatured),
        isActive: isActive !== false,
        sortOrder: Number(sortOrder) || 99,
      })
      .returning();
    res.status(201).json({ service: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create service.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/admin/services/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const {
      name,
      category,
      shortDescription,
      fullDescription,
      startingPrice,
      durationMinutes,
      imageUrl,
      highlights,
      isFeatured,
      isActive,
      sortOrder,
    } = req.body || {};

    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (name !== undefined) updateData.name = String(name).trim();
    if (category !== undefined) updateData.category = String(category).trim();
    if (shortDescription !== undefined) updateData.shortDescription = String(shortDescription).trim();
    if (fullDescription !== undefined) updateData.fullDescription = String(fullDescription).trim();
    if (startingPrice !== undefined) {
      updateData.startingPrice =
        startingPrice === '' || startingPrice === null ? null : Number(startingPrice);
    }
    if (durationMinutes !== undefined) {
      updateData.durationMinutes = Math.max(15, Number(durationMinutes) || 45);
    }
    if (imageUrl !== undefined) updateData.imageUrl = String(imageUrl).trim();
    if (Array.isArray(highlights)) updateData.highlights = highlights;
    if (isFeatured !== undefined) updateData.isFeatured = Boolean(isFeatured);
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    if (sortOrder !== undefined) updateData.sortOrder = Number(sortOrder) || 0;

    const [updated] = await db
      .update(services)
      .set(updateData)
      .where(eq(services.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Service not found.' });
    res.json({ service: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update service.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/admin/services/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(services).where(eq(services.id, id));
    res.json({ deleted: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete service.';
    res.status(500).json({ error: message });
  }
});

// Admin Staff CRUD
app.post('/api/admin/staff', async (req, res) => {
  try {
    const { name, roleTitle, specialization, bio, photoUrl, workingDays, startTime, endTime, isAvailable } =
      req.body || {};
    if (!name || !roleTitle || !specialization) {
      return res.status(400).json({ error: 'Name, role title, and specialization are required.' });
    }
    const [created] = await db
      .insert(staff)
      .values({
        name: String(name).trim(),
        roleTitle: String(roleTitle).trim(),
        specialization: String(specialization).trim(),
        bio: String(bio || '').trim(),
        photoUrl: String(photoUrl || '').trim(),
        workingDays: Array.isArray(workingDays) ? workingDays.map(Number) : [1, 2, 3, 4, 5, 6],
        startTime: String(startTime || '10:00'),
        endTime: String(endTime || '20:30'),
        isAvailable: isAvailable !== false,
      })
      .returning();
    res.status(201).json({ staff: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create staff profile.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/admin/staff/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, roleTitle, specialization, bio, photoUrl, workingDays, startTime, endTime, isAvailable } =
      req.body || {};
    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = String(name).trim();
    if (roleTitle !== undefined) updateData.roleTitle = String(roleTitle).trim();
    if (specialization !== undefined) updateData.specialization = String(specialization).trim();
    if (bio !== undefined) updateData.bio = String(bio).trim();
    if (photoUrl !== undefined) updateData.photoUrl = String(photoUrl).trim();
    if (Array.isArray(workingDays)) updateData.workingDays = workingDays.map(Number);
    if (startTime !== undefined) updateData.startTime = String(startTime);
    if (endTime !== undefined) updateData.endTime = String(endTime);
    if (isAvailable !== undefined) updateData.isAvailable = Boolean(isAvailable);

    const [updated] = await db.update(staff).set(updateData).where(eq(staff.id, id)).returning();
    if (!updated) return res.status(404).json({ error: 'Staff member not found.' });
    res.json({ staff: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update staff.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/admin/staff/:id', async (req, res) => {
  try {
    await db.delete(staff).where(eq(staff.id, Number(req.params.id)));
    res.json({ deleted: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete staff.';
    res.status(500).json({ error: message });
  }
});

// Admin Gallery CRUD
app.post('/api/admin/gallery', async (req, res) => {
  try {
    const { title, category, caption, imageUrl, beforeImageUrl, isBeforeAfter, isActive } =
      req.body || {};
    if (!title || !category || !imageUrl) {
      return res.status(400).json({ error: 'Title, category, and image URL are required.' });
    }
    const [created] = await db
      .insert(galleryItems)
      .values({
        title: String(title).trim(),
        category: String(category).trim(),
        caption: String(caption || '').trim(),
        imageUrl: String(imageUrl).trim(),
        beforeImageUrl: beforeImageUrl ? String(beforeImageUrl).trim() : null,
        isBeforeAfter: Boolean(isBeforeAfter),
        isActive: isActive !== false,
      })
      .returning();
    res.status(201).json({ item: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to add gallery image.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/admin/gallery/:id', async (req, res) => {
  try {
    await db.delete(galleryItems).where(eq(galleryItems.id, Number(req.params.id)));
    res.json({ deleted: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete gallery item.';
    res.status(500).json({ error: message });
  }
});

// Admin Offers CRUD
app.post('/api/admin/offers', async (req, res) => {
  try {
    const { title, offerType, description, discountLabel, promoCode, validUntil, imageUrl, isActive } =
      req.body || {};
    if (!title || !offerType || !description || !discountLabel) {
      return res.status(400).json({ error: 'Title, type, discount label, and description are required.' });
    }
    const [created] = await db
      .insert(offers)
      .values({
        title: String(title).trim(),
        offerType: String(offerType).trim(),
        description: String(description).trim(),
        discountLabel: String(discountLabel).trim(),
        promoCode: String(promoCode || '').trim().toUpperCase(),
        validUntil: String(validUntil || '').trim(),
        imageUrl:
          String(imageUrl || '').trim() || '/src/assets/images/salon_reception_desk_1795798282584.jpg',
        isActive: isActive !== false,
      })
      .returning();
    res.status(201).json({ offer: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create offer.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/admin/offers/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { title, offerType, description, discountLabel, promoCode, validUntil, imageUrl, isActive } =
      req.body || {};
    const updateData: Record<string, unknown> = {};
    if (title !== undefined) updateData.title = String(title).trim();
    if (offerType !== undefined) updateData.offerType = String(offerType).trim();
    if (description !== undefined) updateData.description = String(description).trim();
    if (discountLabel !== undefined) updateData.discountLabel = String(discountLabel).trim();
    if (promoCode !== undefined) updateData.promoCode = String(promoCode).trim().toUpperCase();
    if (validUntil !== undefined) updateData.validUntil = String(validUntil).trim();
    if (imageUrl !== undefined) updateData.imageUrl = String(imageUrl).trim();
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);

    const [updated] = await db.update(offers).set(updateData).where(eq(offers.id, id)).returning();
    if (!updated) return res.status(404).json({ error: 'Offer not found.' });
    res.json({ offer: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update offer.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/admin/offers/:id', async (req, res) => {
  try {
    await db.delete(offers).where(eq(offers.id, Number(req.params.id)));
    res.json({ deleted: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete offer.';
    res.status(500).json({ error: message });
  }
});

// Admin Testimonials CRUD
app.post('/api/admin/testimonials', async (req, res) => {
  try {
    const { customerName, serviceTaken, rating, review, photoUrl, isPublished } = req.body || {};
    if (!customerName || !review) {
      return res.status(400).json({ error: 'Customer name and review text are required.' });
    }
    const [created] = await db
      .insert(testimonials)
      .values({
        customerName: String(customerName).trim(),
        serviceTaken: String(serviceTaken || '').trim(),
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        review: String(review).trim(),
        photoUrl: String(photoUrl || '').trim(),
        isPublished: isPublished !== false,
      })
      .returning();
    res.status(201).json({ testimonial: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to add testimonial.';
    res.status(500).json({ error: message });
  }
});

app.patch('/api/admin/testimonials/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { customerName, serviceTaken, rating, review, photoUrl, isPublished } = req.body || {};
    const updateData: Record<string, unknown> = {};
    if (customerName !== undefined) updateData.customerName = String(customerName).trim();
    if (serviceTaken !== undefined) updateData.serviceTaken = String(serviceTaken).trim();
    if (rating !== undefined) updateData.rating = Math.min(5, Math.max(1, Number(rating) || 5));
    if (review !== undefined) updateData.review = String(review).trim();
    if (photoUrl !== undefined) updateData.photoUrl = String(photoUrl).trim();
    if (isPublished !== undefined) updateData.isPublished = Boolean(isPublished);

    const [updated] = await db
      .update(testimonials)
      .set(updateData)
      .where(eq(testimonials.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Testimonial not found.' });
    res.json({ testimonial: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update testimonial.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/admin/testimonials/:id', async (req, res) => {
  try {
    await db.delete(testimonials).where(eq(testimonials.id, Number(req.params.id)));
    res.json({ deleted: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete testimonial.';
    res.status(500).json({ error: message });
  }
});

// Admin Blocked Slots
app.post('/api/admin/blocked-slots', async (req, res) => {
  try {
    const { blockDate, isFullDay, startTime, endTime, staffId, reason } = req.body || {};
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(blockDate || ''))) {
      return res.status(400).json({ error: 'Valid date (YYYY-MM-DD) is required.' });
    }
    const [created] = await db
      .insert(blockedSlots)
      .values({
        blockDate,
        isFullDay: Boolean(isFullDay),
        startTime: isFullDay ? null : String(startTime || '10:00'),
        endTime: isFullDay ? null : String(endTime || '12:00'),
        staffId: staffId ? Number(staffId) : null,
        reason: String(reason || '').trim(),
      })
      .returning();
    res.status(201).json({ blockedSlot: created });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create blocked slot.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/admin/blocked-slots/:id', async (req, res) => {
  try {
    await db.delete(blockedSlots).where(eq(blockedSlots.id, Number(req.params.id)));
    res.json({ deleted: true });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to remove blocked slot.';
    res.status(500).json({ error: message });
  }
});

// Admin Inquiries status update
app.patch('/api/admin/inquiries/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status } = req.body || {};
    const [updated] = await db
      .update(inquiries)
      .set({ status: String(status || 'Replied') })
      .where(eq(inquiries.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Inquiry not found.' });
    res.json({ inquiry: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update inquiry.';
    res.status(500).json({ error: message });
  }
});

// Admin Salon Settings Update
app.put('/api/admin/settings', async (req, res) => {
  try {
    const current = await getSalonSettings();
    const b = req.body || {};
    const [updated] = await db
      .update(salonSettings)
      .set({
        salonName: b.salonName ?? current.salonName,
        tagline: b.tagline ?? current.tagline,
        addressLine: b.addressLine ?? current.addressLine,
        city: b.city ?? current.city,
        state: b.state ?? current.state,
        pincode: b.pincode ?? current.pincode,
        latitude: b.latitude !== undefined ? Number(b.latitude) : current.latitude,
        longitude: b.longitude !== undefined ? Number(b.longitude) : current.longitude,
        phone: b.phone ?? current.phone,
        whatsappNumber: b.whatsappNumber ?? current.whatsappNumber,
        email: b.email ?? current.email,
        instagramUrl: b.instagramUrl ?? current.instagramUrl,
        facebookUrl: b.facebookUrl ?? current.facebookUrl,
        openingTime: b.openingTime ?? current.openingTime,
        closingTime: b.closingTime ?? current.closingTime,
        weeklyHolidays: Array.isArray(b.weeklyHolidays)
          ? b.weeklyHolidays.map(Number)
          : current.weeklyHolidays,
        bufferMinutes:
          b.bufferMinutes !== undefined ? Number(b.bufferMinutes) : current.bufferMinutes,
        slotIntervalMinutes:
          b.slotIntervalMinutes !== undefined
            ? Number(b.slotIntervalMinutes)
            : current.slotIntervalMinutes,
        allowStylistSelection:
          b.allowStylistSelection !== undefined
            ? Boolean(b.allowStylistSelection)
            : current.allowStylistSelection,
        advancePaymentPercent:
          b.advancePaymentPercent !== undefined
            ? Number(b.advancePaymentPercent)
            : current.advancePaymentPercent,
        updatedAt: new Date(),
      })
      .where(eq(salonSettings.id, current.id))
      .returning();

    res.json({ settings: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update settings.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Shree ji Unisex Salon server running on http://0.0.0.0:${port}`);
  });
}

startServer();
