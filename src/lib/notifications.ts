import crypto from 'crypto';

export interface NotificationResult {
  whatsapp: {
    sentViaApi: boolean;
    configured: boolean;
    clickToChatUrl: string | null;
    error?: string;
  };
  email: {
    sent: boolean;
    configured: boolean;
    error?: string;
  };
}

export function formatIndianPhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppConfirmationLink(params: {
  salonWhatsappNumber: string;
  bookingCode: string;
  customerName: string;
  date: string;
  timeLabel: string;
  servicesText: string;
}): string | null {
  const cleanSalonPhone = formatIndianPhoneForWhatsApp(params.salonWhatsappNumber);
  if (!cleanSalonPhone || cleanSalonPhone.length < 10) return null;
  const msg = [
    `Hello Shree ji Unisex Salon,`,
    `I have booked an appointment.`,
    `Booking ID: ${params.bookingCode}`,
    `Name: ${params.customerName}`,
    `Services: ${params.servicesText}`,
    `Date & Time: ${params.date} at ${params.timeLabel} (IST)`,
  ].join('\n');
  return `https://wa.me/${cleanSalonPhone}?text=${encodeURIComponent(msg)}`;
}

export async function dispatchBookingNotifications(params: {
  salonWhatsappNumber: string;
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  date: string;
  timeLabel: string;
  servicesText: string;
  status: string;
}): Promise<NotificationResult> {
  const clickToChatUrl = buildWhatsAppConfirmationLink({
    salonWhatsappNumber: params.salonWhatsappNumber,
    bookingCode: params.bookingCode,
    customerName: params.customerName,
    date: params.date,
    timeLabel: params.timeLabel,
    servicesText: params.servicesText,
  });

  const waToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const waPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const whatsappConfigured = Boolean(waToken && waPhoneId);

  let waSent = false;
  let waError: string | undefined;

  if (whatsappConfigured) {
    try {
      const to = formatIndianPhoneForWhatsApp(params.customerPhone);
      const res = await fetch(`https://graph.facebook.com/v19.0/${waPhoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${waToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: {
            body: `Shree ji Unisex Salon, Indore — Appointment ${params.status}\nBooking ID: ${params.bookingCode}\nServices: ${params.servicesText}\nDate: ${params.date}\nTime: ${params.timeLabel} IST`,
          },
        }),
      });
      waSent = res.ok;
      if (!res.ok) {
        waError = `WhatsApp API returned status ${res.status}`;
      }
    } catch (err) {
      waError = err instanceof Error ? err.message : 'WhatsApp delivery error';
    }
  }

  const resendKey = process.env.RESEND_API_KEY;
  const emailFrom = process.env.EMAIL_FROM;
  const emailConfigured = Boolean(resendKey && emailFrom && params.customerEmail);

  let emailSent = false;
  let emailError: string | undefined;

  if (resendKey && emailFrom && params.customerEmail) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [params.customerEmail],
          subject: `Appointment ${params.status} — ${params.bookingCode} | Shree ji Unisex Salon`,
          text: `Namaste ${params.customerName},\n\nYour appointment at Shree ji Unisex Salon (Indore) is ${params.status}.\n\nBooking ID: ${params.bookingCode}\nServices: ${params.servicesText}\nDate: ${params.date}\nTime: ${params.timeLabel} (IST)\n\nWarm regards,\nShree ji Unisex Salon`,
        }),
      });
      emailSent = res.ok;
      if (!res.ok) {
        emailError = `Email service returned status ${res.status}`;
      }
    } catch (err) {
      emailError = err instanceof Error ? err.message : 'Email delivery error';
    }
  }

  return {
    whatsapp: {
      sentViaApi: waSent,
      configured: whatsappConfigured,
      clickToChatUrl,
      error: waError,
    },
    email: {
      sent: emailSent,
      configured: Boolean(resendKey && emailFrom),
      error: emailError,
    },
  };
}

export function isRazorpayConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export async function createRazorpayOrder(amountInRupees: number, receipt: string) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error('Razorpay API keys are not configured.');
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: Math.round(amountInRupees * 100),
      currency: 'INR',
      receipt,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Razorpay order creation failed: ${text}`);
  }
  const order = await res.json();
  return { order, keyId };
}

export function verifyRazorpaySignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');
  return expected === params.signature;
}
