import { Measurement } from '../types';

/**
 * Input sanitizers — prevent disallowed characters as the user types.
 */

/** Letters and spaces (plus common name punctuation . ' -) — strips numbers and other symbols. */
export function sanitizeName(value: string, maxLen = 50): string {
  return value
    .replace(/[^a-zA-Z\s.'-]/g, '')
    .replace(/^\s+/, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, maxLen);
}

/** City / State: letters, spaces, and common location punctuation. */
export function sanitizeCityState(value: string, maxLen = 40): string {
  return sanitizeName(value, maxLen);
}

/** Digits only, capped at maxLen. */
export function sanitizeDigits(value: string, maxLen: number): string {
  return value.replace(/\D/g, '').slice(0, maxLen);
}

/** Decimal numbers (digits + at most one dot, max 2 decimals). */
export function sanitizeDecimal(value: string, maxLen = 6): string {
  const cleaned = value.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  const formatted =
    parts.length > 1 ? `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}` : parts[0];
  return formatted.slice(0, maxLen);
}

/** Credit/Debit card number formatted as XXXX XXXX XXXX XXXX (16 digits max). */
export function sanitizeCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  const groups = digits.match(/.{1,4}/g);
  return groups ? groups.join(' ') : digits;
}

/** Card expiry formatted as MM/YY (4 digits max). */
export function sanitizeCardExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }
  return digits;
}

/** Alphanumeric uppercase UTR / transaction reference (max 22 chars). */
export function sanitizeUtr(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 22);
}

/** Order ID: uppercase letters, digits, hyphens (max 20 chars). */
export function sanitizeOrderId(value: string): string {
  return value.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase().slice(0, 20);
}

/**
 * Field validators — return a user-friendly error message or null if valid.
 */

export function validateName(value: string, label = 'Full name'): string | null {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  if (/[^a-zA-Z\s.'-]/.test(trimmed)) {
    return `${label} can contain only letters, spaces, and basic punctuation.`;
  }
  if (trimmed.length < 2) return `${label} must be at least 2 characters.`;
  if (trimmed.length > 50) return `${label} must be 50 characters or fewer.`;
  return null;
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Email address is required.';
  if (trimmed.length > 100) return 'Email address is too long.';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) return 'Please enter a valid email address (e.g. name@example.com).';
  return null;
}

export function validatePhone(value: string, label = 'Mobile number'): string | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) return `${label} is required.`;
  if (digits.length !== 10) return `${label} must be exactly 10 digits.`;
  if (!/^[6-9]/.test(digits)) return `Please enter a valid Indian mobile number (starts with 6–9).`;
  return null;
}

export function validateEmailOrPhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Please enter your email or 10-digit mobile number.';
  if (/^\d+$/.test(trimmed)) {
    return validatePhone(trimmed, 'Mobile number');
  }
  return validateEmail(trimmed);
}

export function validateNewPassword(value: string): string | null {
  if (!value) return 'Password is required.';
  if (value.length < 8) return 'Password must be at least 8 characters long.';
  if (value.length > 64) return 'Password must be 64 characters or fewer.';
  if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

export function validateLoginPassword(value: string): string | null {
  if (!value) return 'Password is required.';
  if (value.length < 4) return 'Password is too short.';
  if (value.length > 64) return 'Password must be 64 characters or fewer.';
  return null;
}

export function validatePincode(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 'Pincode is required.';
  if (digits.length !== 6) return 'Pincode must be exactly 6 digits.';
  if (/^0/.test(digits)) return 'Please enter a valid 6-digit Indian pincode.';
  return null;
}

export function validateAddress(value: string, label = 'Address'): string | null {
  const trimmed = value.trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length < 10) return `Please enter a complete ${label.toLowerCase()} (min 10 characters).`;
  if (trimmed.length > 250) return `${label} must be 250 characters or fewer.`;
  return null;
}

export function validateCardholderName(value: string): string | null {
  return validateName(value, 'Cardholder name');
}

export function validateCardNumber(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 'Card number is required.';
  if (digits.length !== 16) return 'Card number must be exactly 16 digits.';
  return null;
}

export function validateCardExpiry(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})$/.exec(value.trim());
  if (!match) return 'Enter expiry date in MM/YY format.';
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return 'Expiry month must be between 01 and 12.';
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return 'This card has expired.';
  }
  if (year > currentYear + 25) return 'Please check the expiry year.';
  return null;
}

export function validateCardCvv(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 'CVV is required.';
  if (digits.length < 3 || digits.length > 4) return 'CVV must be 3 or 4 digits.';
  return null;
}

export function validateUtr(value: string): string | null {
  const clean = value.replace(/[^a-zA-Z0-9]/g, '').trim();
  if (!clean) return 'UTR reference number is required.';
  if (clean.length < 12 || clean.length > 22) {
    return 'UTR must be between 12 and 22 alphanumeric characters.';
  }
  return null;
}

export const MEASUREMENT_BOUNDS: Partial<
  Record<keyof Measurement, { label: string; min: number; max: number }>
> = {
  bust: { label: 'Bust', min: 24, max: 60 },
  waist: { label: 'Waist', min: 20, max: 56 },
  shoulder: { label: 'Shoulder', min: 10, max: 22 },
  blouseLength: { label: 'Blouse length', min: 10, max: 24 },
  sleeveLength: { label: 'Sleeve length', min: 1, max: 28 },
  armhole: { label: 'Armhole', min: 10, max: 28 },
  frontNeck: { label: 'Front neck depth', min: 2, max: 14 },
  backNeck: { label: 'Back neck depth', min: 1, max: 16 },
};

export function validateMeasurements(
  m: Measurement,
  requireCore = false
): string | null {
  if (requireCore) {
    if (!String(m.bust ?? '').trim() || !String(m.waist ?? '').trim()) {
      return 'Please enter at least your Bust and Waist measurements (or choose "Send Sample Blouse").';
    }
  }
  for (const [key, rule] of Object.entries(MEASUREMENT_BOUNDS)) {
    const raw = String(m[key as keyof Measurement] ?? '').trim();
    if (!raw) continue;
    const num = Number(raw);
    if (Number.isNaN(num) || num < rule.min || num > rule.max) {
      return `${rule.label} must be between ${rule.min}" and ${rule.max}".`;
    }
  }
  return null;
}

export function validatePrice(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Price is required.';
  const num = Number(trimmed);
  if (Number.isNaN(num) || num < 100 || num > 200000) {
    return 'Price must be between ₹100 and ₹2,00,000.';
  }
  return null;
}

export function validateImageUrl(value: string, required = true): string | null {
  const trimmed = value.trim();
  if (!trimmed) return required ? 'Image URL is required.' : null;
  if (
    !trimmed.startsWith('https://') &&
    !trimmed.startsWith('http://') &&
    !trimmed.startsWith('data:image/')
  ) {
    return 'Image URL must start with https:// or http://.';
  }
  return null;
}
