import { Linking } from 'react-native';
import { showAtelierPrompt } from '../components/AtelierPrompt';
import { APP_CONFIG, formatINR } from '../constants/config';
import { Design, Order } from '../types';

export async function openWhatsApp(message: string) {
  const url = `https://wa.me/${APP_CONFIG.boutiquePhone}?text=${encodeURIComponent(message)}`;
  try {
    await Linking.openURL(url);
  } catch {
    showAtelierPrompt(
      'WhatsApp Unavailable',
      `Please message us directly on WhatsApp at +${APP_CONFIG.boutiquePhone}.`
    );
  }
}

export function inquireDesignOnWhatsApp(design: Design) {
  const msg =
    `Namaste Ammaji Fashions!\n` +
    `I would like to know more about this design:\n` +
    `• Design: *${design.name}*\n` +
    `• Category: ${design.category?.name || 'Bespoke'}\n` +
    `• Price: ${formatINR(design.price)}\n\n` +
    `Please share customization options & stitching timeline.`;
  return openWhatsApp(msg);
}

export function inquireOrderOnWhatsApp(order: Order, topic = 'order update') {
  const designName = order.design?.name || order.customDesignName || 'Custom Bespoke Blouse';
  const msg =
    `Namaste Ammaji Fashions!\n` +
    `Regarding ${topic} for:\n` +
    `• Order ID: *#${order.orderNumber}*\n` +
    `• Design: ${designName}\n` +
    `• Status: ${order.orderStatus.replace(/_/g, ' ')}\n` +
    (order.transactionNumber ? `• Ref: ${order.transactionNumber}\n` : '') +
    `\nKindly assist me.`;
  return openWhatsApp(msg);
}

export function buildUpiUri(params: {
  vpa: string;
  payeeName: string;
  amount: number;
  note: string;
  refId?: string;
  scheme?: string;
}): string {
  const cleanVpa = params.vpa.trim();
  const cleanName = encodeURIComponent(params.payeeName.trim());
  const cleanAmount = Math.max(1, Number(params.amount || 0)).toFixed(2);
  const cleanNote = encodeURIComponent(
    params.note.replace(/[^a-zA-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40)
  );
  const cleanRef = (params.refId || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 30);
  const baseScheme = params.scheme || 'upi://pay';

  // Keep '@' unencoded in pa= so PhonePe, GPay & Paytm parse the UPI handle reliably
  return (
    `${baseScheme}?pa=${cleanVpa}` +
    `&pn=${cleanName}` +
    (cleanRef ? `&tr=${cleanRef}` : '') +
    `&tn=${cleanNote}` +
    `&am=${cleanAmount}` +
    `&cu=INR`
  );
}

const UPI_APP_SCHEMES: Record<string, string> = {
  PhonePe: 'phonepe://pay',
  'Google Pay': 'tez://upi/pay',
  Paytm: 'paytmmp://pay',
};

export async function openUpiApp(upiUri: string, preferredApp?: string): Promise<boolean> {
  const candidates: string[] = [];
  if (preferredApp && UPI_APP_SCHEMES[preferredApp] && upiUri.startsWith('upi://pay')) {
    candidates.push(upiUri.replace('upi://pay', UPI_APP_SCHEMES[preferredApp]));
  }
  candidates.push(upiUri);

  // Try direct openURL first — Android 11+ canOpenURL() returns false without <queries> entries
  for (const uri of candidates) {
    try {
      await Linking.openURL(uri);
      return true;
    } catch {
      // Fall through to next handler
    }
  }
  return false;
}

export function inquireAlterationOnWhatsApp(
  order: Order,
  areas: string[],
  transit: 'PICKUP' | 'DROP',
  notes?: string
) {
  const designName = order.design?.name || order.customDesignName || 'Custom Bespoke Blouse';
  const msg =
    `*ALTERATION REQUEST — AMMAJI FASHIONS*\n` +
    `• Order ID: *#${order.orderNumber}*\n` +
    `• Design: ${designName}\n` +
    `• Areas: ${areas.join(', ')}\n` +
    `• Handover: ${transit === 'PICKUP' ? 'Doorstep Pickup' : 'Drop at Atelier'}\n` +
    (notes?.trim() ? `• Notes: ${notes.trim()}\n` : '') +
    `\nPlease confirm a convenient slot for complimentary alteration.`;
  return openWhatsApp(msg);
}

export function sharePaymentProofOnWhatsApp(
  order: Order,
  amount: number,
  paymentType: 'FULL' | 'ADVANCE_20',
  upiRef?: string
) {
  const cleanRef = upiRef?.trim();
  const plan = paymentType === 'ADVANCE_20' ? '20% Advance' : 'Full Payment';
  const msg =
    `*PAYMENT PROOF — AMMAJI FASHIONS*\n` +
    `• Order ID: *#${order.orderNumber}*\n` +
    `• Amount Paid: *${formatINR(amount)}* (${plan})\n` +
    (cleanRef ? `• UPI Ref / UTR: ${cleanRef}\n` : '') +
    `\nI am attaching my payment screenshot below. Kindly verify and confirm my order.`;
  return openWhatsApp(msg);
}
