import { RETENTION_DAYS } from '../types/employee';

/**
 * Pure-JS SHA-256 fallback so password hashing also works in non-HTTPS local LAN testing
 * where Web Crypto (crypto.subtle) may be unavailable.
 */
function sha256Fallback(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let i = 0;
  let j = 0;
  let result = '';

  const words: number[] = [];
  const utf8 = unescape(encodeURIComponent(ascii));
  const asciiBitLength = utf8.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, number> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  let padded = utf8 + '\x80';
  while ((padded.length % 64) - 56) padded += '\x00';
  for (i = 0; i < padded.length; i++) {
    j = padded.charCodeAt(i);
    if (j >> 8) return '';
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (i = 0; i < 8; i++) {
    for (j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export async function hashPassword(password: string, salt = ''): Promise<string> {
  const input = `${salt}${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    try {
      const encoded = new TextEncoder().encode(input);
      const buffer = await crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return sha256Fallback(input);
    }
  }
  return sha256Fallback(input);
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 8)}`;
  }
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  }
  const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function generateTempPassword(length = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#';
  const charCount = chars.length;
  const maxValid = 256 - (256 % charCount);
  let result = '';

  while (result.length < length) {
    const buffer = new Uint8Array(length);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      crypto.getRandomValues(buffer);
    } else {
      throw new Error('Secure random generator (crypto.getRandomValues) is unavailable.');
    }
    for (let i = 0; i < buffer.length && result.length < length; i++) {
      if (buffer[i] < maxValid) {
        result += chars.charAt(buffer[i] % charCount);
      }
    }
  }
  return result;
}

export function sanitizeMailtoHref(rawEmail: string): string {
  const cleaned = rawEmail.replace(/[\r\n]/g, '').trim();
  return `mailto:${encodeURIComponent(cleaned)}`;
}

export function sanitizeTelHref(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^\d+\s()-]/g, '').trim();
  return `tel:${cleaned}`;
}

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'Not set';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getDaysRemaining(purgeAt: string | null | undefined): number {
  if (!purgeAt) return RETENTION_DAYS;
  const diffMs = new Date(purgeAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function isValidEmail(email: string): boolean {
  const cleaned = email.trim();
  if (!cleaned || cleaned.length > 254) return false;
  if (cleaned.includes('..')) return false;
  const parts = cleaned.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || local.startsWith('.') || local.endsWith('.')) return false;
  if (!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) return false;
  if (!domain || domain.length > 253 || domain.startsWith('.') || domain.endsWith('.')) return false;
  const labels = domain.split('.');
  if (labels.length < 2) return false;
  const tld = labels[labels.length - 1];
  if (!/^[A-Za-z]{2,}$/.test(tld)) return false;
  return labels.every(
    (label) => label.length > 0 && label.length <= 63 && /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/.test(label)
  );
}

export function getEmailValidationError(email: string): string | null {
  const cleaned = email.trim();
  if (!cleaned) return 'Please enter your personal email address.';
  if (!isValidEmail(cleaned)) {
    return 'Please enter a valid email address (e.g. name@gmail.com).';
  }
  return null;
}

export function isValidPhone(phone: string): boolean {
  const cleaned = phone.trim();
  if (!cleaned) return false;
  // Allow only digits, optional leading +, spaces, hyphens, and parentheses
  if (!/^\+?[\d\s()-]+$/.test(cleaned)) return false;
  const digits = cleaned.replace(/\D/g, '');
  // Reject repeated single-digit placeholders like 0000000000 or 9999999999
  if (/^(\d)\1+$/.test(digits)) return false;
  // Indian mobile with +91 / 91 prefix
  if (cleaned.startsWith('+91') || (digits.length === 12 && digits.startsWith('91'))) {
    const national = digits.slice(2);
    return /^[6-9]\d{9}$/.test(national);
  }
  // Plain 10-digit number (Indian mobile format)
  if (digits.length === 10 && !cleaned.startsWith('+')) {
    return /^[6-9]\d{9}$/.test(digits);
  }
  // Other international numbers with explicit country code (+...)
  if (cleaned.startsWith('+')) {
    return digits.length >= 8 && digits.length <= 15;
  }
  return false;
}

export function getPhoneValidationError(phone: string): string | null {
  const cleaned = phone.trim();
  if (!cleaned) return 'Please enter your personal phone number.';
  if (!/^\+?[\d\s()-]+$/.test(cleaned)) {
    return 'Phone number can only contain digits, spaces, hyphens, parentheses, or a leading +.';
  }
  const digits = cleaned.replace(/\D/g, '');
  if (/^(\d)\1+$/.test(digits)) {
    return 'Please enter a real phone number.';
  }
  if (!isValidPhone(cleaned)) {
    return 'Enter a valid 10-digit mobile number (e.g. 9876543210 or +91 98765 43210).';
  }
  return null;
}
