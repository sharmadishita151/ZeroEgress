/**
 * Deterministic Client-Side Validation Algorithms for ZeroEgress
 * 100% executes in client browser memory.
 */

// --- 1. LUHN MOD-10 ALGORITHM ---
/**
 * Validates credit card number candidates using the Luhn Mod-10 algorithm.
 * Rejects non-numeric characters, numbers outside 13-19 digits, and all-zero strings.
 */
export function isValidLuhn(rawInput: string): boolean {
  const digits = rawInput.replace(/[\s-]/g, '');

  // Must consist only of digits, length 13 to 19
  if (!/^\d{13,19}$/.test(digits)) {
    return false;
  }

  // Reject all-zeros (e.g. 0000000000000000)
  if (/^0+$/.test(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  // Process digits from right to left
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

// --- 2. VERHOEFF DIHEDRAL D5 CHECKSUM ALGORITHM ---
// Multiplication table d for Dihedral Group D5
const VERHOEFF_D: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

// Permutation table p
const VERHOEFF_P: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

// Inverse table inv
export const VERHOEFF_INV: number[] = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

/**
 * Validates Indian Aadhaar 12-digit numbers using the Verhoeff dihedral algorithm
 * and structural bounds (starts with 2-9, exactly 12 digits).
 */
export function isValidVerhoeff(rawInput: string): boolean {
  const digits = rawInput.replace(/[\s-]/g, '');

  // Aadhaar numbers must be exactly 12 digits, cannot start with 0 or 1
  if (!/^[2-9]\d{11}$/.test(digits)) {
    return false;
  }

  // Reject obvious repeated digits sequence e.g., 222222222222
  if (/^(\d)\1{11}$/.test(digits)) {
    return false;
  }

  let c = 0;
  // Process the digits in reverse order
  const reversed = digits.split('').reverse().map(Number);

  for (let i = 0; i < reversed.length; i++) {
    const digit = reversed[i];
    const permuted = VERHOEFF_P[i % 8][digit];
    c = VERHOEFF_D[c][permuted];
  }

  return c === 0;
}

/**
 * Helper to compute Verhoeff checksum digit for a given numeric string (for synthetic test generator)
 */
export function computeVerhoeffCheckDigit(numericPrefix: string): number {
  const reversed = numericPrefix.split('').reverse().map(Number);
  let c = 0;
  for (let i = 0; i < reversed.length; i++) {
    const digit = reversed[i];
    const permuted = VERHOEFF_P[(i + 1) % 8][digit];
    c = VERHOEFF_D[c][permuted];
  }
  return VERHOEFF_INV[c];
}

// --- 3. INDIAN PAN (PERMANENT ACCOUNT NUMBER) GRAMMAR ---
export const PAN_HOLDER_TYPES: Record<string, string> = {
  P: 'Individual (Person)',
  C: 'Company',
  H: 'Hindu Undivided Family (HUF)',
  F: 'Firm / Partnership',
  A: 'Association of Persons (AOP)',
  T: 'Trust',
  B: 'Body of Individuals (BOI)',
  L: 'Local Authority',
  J: 'Artificial Juridical Person',
  G: 'Government Entity',
  D: 'Department / Defense / Test Entity',
};

/**
 * Validates Indian PAN card number format:
 * Exactly 10 characters:
 * - 3 uppercase letters
 * - 4th letter: entity status [PCHFATBLJGD]
 * - 5th letter: first letter of holder surname/name
 * - 4 numeric digits
 * - 1 trailing uppercase check letter
 */
export function isValidPan(token: string): boolean {
  if (!/^[A-Z]{3}[PCHFATBLJGD][A-Z][0-9]{4}[A-Z]$/.test(token.toUpperCase())) {
    return false;
  }
  return true;
}

export function getPanHolderDescription(pan: string): string {
  if (!isValidPan(pan)) return 'Unknown';
  const typeCode = pan.charAt(3).toUpperCase();
  return PAN_HOLDER_TYPES[typeCode] || 'Registered Entity';
}

// --- 4. IP ADDRESS BOUNDS (IPv4 & IPv6) ---
/**
 * Validates IPv4 address string:
 * Must have exactly 4 octets separated by dots.
 * Each octet must be 0 <= n <= 255 with no leading zeros (unless single '0').
 */
export function isValidIpv4(ip: string): boolean {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) {
    return false;
  }

  for (const part of parts) {
    // Only digits
    if (!/^\d+$/.test(part)) {
      return false;
    }
    // No leading zeroes unless single '0'
    if (part.length > 1 && part.startsWith('0')) {
      return false;
    }
    const num = parseInt(part, 10);
    if (isNaN(num) || num < 0 || num > 255) {
      return false;
    }
  }

  return true;
}

/**
 * Validates standard and compressed IPv6 addresses.
 */
export function isValidIpv6(ip: string): boolean {
  const trimmed = ip.trim();
  if (!trimmed || trimmed.length > 45) return false;

  // Check valid IPv6 structure
  const ipv6Regex = /^(([0-9a-fA-F]{1,4}:){7,7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
  return ipv6Regex.test(trimmed);
}

// --- 5. RFC-5322 COMPLIANT EMAIL CHECK ---
export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;

  // RFC-5322 compliant regex for practical client validation with valid top-level domain
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(email)) {
    return false;
  }

  // Ensure TLD is at least 2 chars and not purely numeric
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const domainParts = parts[1].split('.');
  const tld = domainParts[domainParts.length - 1];
  if (!tld || tld.length < 2 || /^\d+$/.test(tld)) {
    return false;
  }

  return true;
}

// --- 6. PHONE NUMBER VALIDATOR ---
/**
 * Validates international E.164, Indian 10-digit (+91/0), and US/standard phone numbers.
 */
export function isValidPhone(phone: string): boolean {
  const digitsOnly = phone.replace(/\D/g, '');

  // Must have between 10 and 15 digits
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return false;
  }

  // Reject all same digits (e.g., 0000000000 or 9999999999)
  if (/^(\d)\1+$/.test(digitsOnly)) {
    return false;
  }

  // Indian mobile check: (+91 or 0 prefix optional) followed by 10 digits starting with 6-9
  if (phone.includes('+91') || digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    const localPart = digitsOnly.slice(-10);
    return /^[6-9]\d{9}$/.test(localPart);
  }

  // Standard 10-digit (US/IN local)
  if (digitsOnly.length === 10) {
    // Area code cannot start with 0 or 1 for US, or if Indian must start with 6-9
    const firstDigit = parseInt(digitsOnly.charAt(0), 10);
    return firstDigit >= 2;
  }

  // General E.164 international format (+1 to +999 followed by 7-14 digits)
  if (phone.startsWith('+')) {
    return digitsOnly.length >= 10 && digitsOnly.length <= 15;
  }

  return true;
}
