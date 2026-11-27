import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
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
} from './schema.ts';
import { ensureSeeded } from './seed.ts';
import {
  getDayOfWeekIST,
  getNowMinutesIST,
  getTodayIST,
  intervalsOverlap,
  minutesToTime,
  timeToMinutes,
} from '../lib/time-ist.ts';

export async function getSalonSettings() {
  try {
    await ensureSeeded();
    const rows = await db.select().from(salonSettings).limit(1);
    return rows[0];
  } catch (error) {
    console.error('Failed to fetch salon settings:', error);
    throw new Error('Failed to load salon settings.', { cause: error });
  }
}

export async function getPublicCatalog() {
  try {
    await ensureSeeded();
    const [settingsRows, serviceRows, staffRows, galleryRows, offerRows, testimonialRows] =
      await Promise.all([
        db.select().from(salonSettings).limit(1),
        db
          .select()
          .from(services)
          .where(eq(services.isActive, true))
          .orderBy(asc(services.sortOrder), asc(services.id)),
        db.select().from(staff).where(eq(staff.isAvailable, true)).orderBy(asc(staff.id)),
        db
          .select()
          .from(galleryItems)
          .where(eq(galleryItems.isActive, true))
          .orderBy(asc(galleryItems.sortOrder), asc(galleryItems.id)),
        db.select().from(offers).where(eq(offers.isActive, true)).orderBy(desc(offers.id)),
        db
          .select()
          .from(testimonials)
          .where(eq(testimonials.isPublished, true))
          .orderBy(desc(testimonials.id)),
      ]);

    return {
      settings: settingsRows[0],
      services: serviceRows,
      staff: staffRows,
      gallery: galleryRows,
      offers: offerRows,
      testimonials: testimonialRows,
    };
  } catch (error) {
    console.error('Failed to fetch public catalog:', error);
    throw new Error('Failed to load salon data.', { cause: error });
  }
}

export interface SlotAvailabilityItem {
  startTime: string;
  endTime: string;
  available: boolean;
  reason?: string;
}

export async function computeAvailability(params: {
  date: string;
  durationMinutes: number;
  staffId?: number | null;
}) {
  try {
    await ensureSeeded();
    const settings = await getSalonSettings();
    const dayOfWeek = getDayOfWeekIST(params.date);
    const todayIST = getTodayIST();
    const nowMinutes = getNowMinutesIST();

    if (params.date < todayIST) {
      return {
        date: params.date,
        closed: true,
        closedReason: 'Selected date is in the past.',
        slots: [] as SlotAvailabilityItem[],
      };
    }

    if (settings.weeklyHolidays.includes(dayOfWeek)) {
      return {
        date: params.date,
        closed: true,
        closedReason: 'Salon is closed for its weekly holiday.',
        slots: [] as SlotAvailabilityItem[],
      };
    }

    const [dayBlocks, activeAppointments, allStaff] = await Promise.all([
      db.select().from(blockedSlots).where(eq(blockedSlots.blockDate, params.date)),
      db
        .select({
          id: appointments.id,
          startTime: appointments.startTime,
          endTime: appointments.endTime,
          staffId: appointments.staffId,
        })
        .from(appointments)
        .where(
          and(
            eq(appointments.appointmentDate, params.date),
            inArray(appointments.status, ['Pending', 'Confirmed'])
          )
        ),
      db.select().from(staff).where(eq(staff.isAvailable, true)),
    ]);

    // Check full-day salon block
    const fullDaySalonBlock = dayBlocks.find((b) => b.isFullDay && b.staffId === null);
    if (fullDaySalonBlock) {
      return {
        date: params.date,
        closed: true,
        closedReason: fullDaySalonBlock.reason || 'Salon is unavailable on this date.',
        slots: [] as SlotAvailabilityItem[],
      };
    }

    const buffer = settings.bufferMinutes ?? 15;
    const interval = settings.slotIntervalMinutes || 30;
    const duration = Math.max(15, params.durationMinutes || 45);

    let windowStart = timeToMinutes(settings.openingTime);
    let windowEnd = timeToMinutes(settings.closingTime);

    let selectedStaff: (typeof allStaff)[number] | undefined;
    if (params.staffId) {
      selectedStaff = allStaff.find((s) => s.id === params.staffId);
      if (!selectedStaff) {
        return {
          date: params.date,
          closed: true,
          closedReason: 'Selected stylist is currently unavailable.',
          slots: [] as SlotAvailabilityItem[],
        };
      }
      if (!selectedStaff.workingDays.includes(dayOfWeek)) {
        return {
          date: params.date,
          closed: true,
          closedReason: `${selectedStaff.name} is off on this day.`,
          slots: [] as SlotAvailabilityItem[],
        };
      }
      const staffFullDayBlock = dayBlocks.find(
        (b) => b.isFullDay && b.staffId === selectedStaff!.id
      );
      if (staffFullDayBlock) {
        return {
          date: params.date,
          closed: true,
          closedReason:
            staffFullDayBlock.reason || `${selectedStaff.name} is unavailable on this date.`,
          slots: [] as SlotAvailabilityItem[],
        };
      }
      windowStart = Math.max(windowStart, timeToMinutes(selectedStaff.startTime));
      windowEnd = Math.min(windowEnd, timeToMinutes(selectedStaff.endTime));
    }

    // Determine eligible stylists on this date when no specific stylist is selected
    const eligibleStaffOnDay = allStaff.filter((s) => {
      if (!s.workingDays.includes(dayOfWeek)) return false;
      if (dayBlocks.some((b) => b.isFullDay && b.staffId === s.id)) return false;
      return true;
    });

    const slots: SlotAvailabilityItem[] = [];
    for (let t = windowStart; t + duration <= windowEnd; t += interval) {
      const slotEnd = t + duration;
      const slotEndWithBuffer = slotEnd + buffer;
      const startStr = minutesToTime(t);
      const endStr = minutesToTime(slotEnd);

      // Past time guard for today IST (allow at least 15 mins lead time)
      if (params.date === todayIST && t < nowMinutes + 15) {
        slots.push({
          startTime: startStr,
          endTime: endStr,
          available: false,
          reason: 'Past time',
        });
        continue;
      }

      // Check salon-wide blocked window
      const salonBlocked = dayBlocks.some((b) => {
        if (b.staffId !== null || b.isFullDay || !b.startTime || !b.endTime) return false;
        return intervalsOverlap(t, slotEnd, timeToMinutes(b.startTime), timeToMinutes(b.endTime));
      });
      if (salonBlocked) {
        slots.push({
          startTime: startStr,
          endTime: endStr,
          available: false,
          reason: 'Blocked',
        });
        continue;
      }

      if (selectedStaff) {
        const staffBlocked = dayBlocks.some((b) => {
          if (b.staffId !== selectedStaff!.id || b.isFullDay || !b.startTime || !b.endTime)
            return false;
          return intervalsOverlap(t, slotEnd, timeToMinutes(b.startTime), timeToMinutes(b.endTime));
        });
        const conflict = activeAppointments.some((appt) => {
          if (appt.staffId !== selectedStaff!.id) return false;
          const aStart = timeToMinutes(appt.startTime);
          const aEnd = timeToMinutes(appt.endTime) + buffer;
          return intervalsOverlap(t, slotEndWithBuffer, aStart, aEnd);
        });
        slots.push({
          startTime: startStr,
          endTime: endStr,
          available: !staffBlocked && !conflict,
          reason: staffBlocked ? 'Stylist blocked' : conflict ? 'Booked' : undefined,
        });
      } else {
        // Any stylist mode: slot is available if at least one eligible stylist (or salon chair capacity) is free
        if (eligibleStaffOnDay.length > 0) {
          const freeStylists = eligibleStaffOnDay.filter((st) => {
            const stStart = timeToMinutes(st.startTime);
            const stEnd = timeToMinutes(st.endTime);
            if (t < stStart || slotEnd > stEnd) return false;
            const stBlocked = dayBlocks.some((b) => {
              if (b.staffId !== st.id || b.isFullDay || !b.startTime || !b.endTime) return false;
              return intervalsOverlap(
                t,
                slotEnd,
                timeToMinutes(b.startTime),
                timeToMinutes(b.endTime)
              );
            });
            if (stBlocked) return false;
            const stBusy = activeAppointments.some((appt) => {
              if (appt.staffId !== st.id) return false;
              const aStart = timeToMinutes(appt.startTime);
              const aEnd = timeToMinutes(appt.endTime) + buffer;
              return intervalsOverlap(t, slotEndWithBuffer, aStart, aEnd);
            });
            return !stBusy;
          });

          // Also count unassigned appointments competing for the pool
          const unassignedOverlaps = activeAppointments.filter((appt) => {
            if (appt.staffId !== null) return false;
            const aStart = timeToMinutes(appt.startTime);
            const aEnd = timeToMinutes(appt.endTime) + buffer;
            return intervalsOverlap(t, slotEndWithBuffer, aStart, aEnd);
          }).length;

          const isAvailable = freeStylists.length > unassignedOverlaps;
          slots.push({
            startTime: startStr,
            endTime: endStr,
            available: isAvailable,
            reason: isAvailable ? undefined : 'Fully booked',
          });
        } else {
          // Fallback chair check if no staff configured
          const anyConflict = activeAppointments.some((appt) => {
            const aStart = timeToMinutes(appt.startTime);
            const aEnd = timeToMinutes(appt.endTime) + buffer;
            return intervalsOverlap(t, slotEndWithBuffer, aStart, aEnd);
          });
          slots.push({
            startTime: startStr,
            endTime: endStr,
            available: !anyConflict,
            reason: anyConflict ? 'Booked' : undefined,
          });
        }
      }
    }

    return {
      date: params.date,
      closed: false,
      closedReason: null,
      slots,
    };
  } catch (error) {
    console.error('Availability calculation failed:', error);
    throw new Error('Unable to check slot availability.', { cause: error });
  }
}

export async function getAppointmentByCode(bookingCode: string) {
  try {
    const rows = await db
      .select()
      .from(appointments)
      .where(eq(appointments.bookingCode, bookingCode))
      .limit(1);
    if (rows.length === 0) return null;
    const appt = rows[0];
    const items = await db
      .select()
      .from(appointmentServices)
      .where(eq(appointmentServices.appointmentId, appt.id));
    let assignedStaff = null;
    if (appt.staffId) {
      const sRows = await db.select().from(staff).where(eq(staff.id, appt.staffId)).limit(1);
      assignedStaff = sRows[0] || null;
    }
    return { ...appt, items, staff: assignedStaff };
  } catch (error) {
    console.error('Failed to fetch appointment:', error);
    throw new Error('Unable to retrieve booking details.', { cause: error });
  }
}

export async function createInquiry(data: {
  name: string;
  phone: string;
  email?: string;
  subject?: string;
  message: string;
}) {
  try {
    const [row] = await db
      .insert(inquiries)
      .values({
        name: data.name,
        phone: data.phone,
        email: data.email || '',
        subject: data.subject || 'General Inquiry',
        message: data.message,
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Failed to save inquiry:', error);
    throw new Error('Unable to submit your inquiry right now.', { cause: error });
  }
}
