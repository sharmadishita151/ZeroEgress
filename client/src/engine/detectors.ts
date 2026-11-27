import { PiiCategory, SanitizationConfig } from '@shared/schemas';
import {
  isValidLuhn,
  isValidVerhoeff,
  isValidPan,
  getPanHolderDescription,
  isValidIpv4,
  isValidIpv6,
  isValidEmail,
  isValidPhone,
} from './validators';

export interface PiiMatch {
  id: string;
  category: PiiCategory;
  rawText: string;
  normalizedValue: string;
  start: number;
  end: number;
  validationProof: string;
}

export interface FalsePositiveDetail {
  category: PiiCategory;
  rawCandidate: string;
  start: number;
  end: number;
  reason: string;
}

export interface DetectionResult {
  matches: PiiMatch[];
  falsePositivesCount: number;
  falsePositiveDetails: FalsePositiveDetail[];
  categoryCounts: Record<PiiCategory, number>;
  totalEntities: number;
  processingTimeMs: number;
}

// ============================================================================
// Pre-compiled regular expressions at module scope for maximum V8 throughput
// ============================================================================
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const CARD_REGEX = /(?:\b|\D)(\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{1,7}|\d{13,19})(?:\b|\D)/g;
const CARD_DIGIT_BOUND_REGEX = /\d[\d -]{11,22}\d/;
const AADHAAR_REGEX = /(?:\b|\D)([2-9]\d{3}[ -]?\d{4}[ -]?\d{4})(?:\b|\D)/g;
const PAN_REGEX = /\b([A-Z]{3}[PCHFATBLJGD][A-Z][0-9]{4}[A-Z])\b/gi;
const IPV4_REGEX = /\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/g;
const IPV6_REGEX = /\b(?:[0-9a-fA-F]{1,4}:){2,7}[0-9a-fA-F]{1,4}\b|\b(?:[0-9a-fA-F]{1,4}:)*::(?:[0-9a-fA-F]{1,4}:)*[0-9a-fA-F]{1,4}\b/g;
const PHONE_REGEX = /(?<!\d)(?:(?:\+\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}|\+91[-.\s]?[6-9]\d{4}[-.\s]?\d{5}|[6-9]\d{9})(?!\d)/g;

/**
 * Deterministically resolves overlapping candidate matches:
 * 1. Sort candidate matches by start offset ascending.
 * 2. If start offsets are equal, sort by length descending (longest match wins).
 * 3. Filter out any candidate that overlaps with an already selected match.
 *
 * @param candidates Array of potential PII matches extracted by regex
 * @returns Array of non-overlapping, prioritized PII matches
 */
export function resolveOverlaps(candidates: PiiMatch[]): PiiMatch[] {
  if (candidates.length === 0) return [];

  // Sort by start asc, length desc
  const sorted = [...candidates].sort((a, b) => {
    if (a.start !== b.start) {
      return a.start - b.start;
    }
    return (b.end - b.start) - (a.end - a.start);
  });

  const resolved: PiiMatch[] = [];
  let lastEnd = -1;

  for (const candidate of sorted) {
    // Only accept if strictly after the previous match
    if (candidate.start >= lastEnd) {
      resolved.push(candidate);
      lastEnd = candidate.end;
    }
  }

  return resolved;
}

/**
 * Scans text and extracts all verified PII entities according to the configuration.
 * Resolves overlaps and logs rejected false positives with detailed rationale.
 *
 * @param text Raw input document text to scan
 * @param config Sanitization configuration defining enabled categories and checksum strictness
 * @returns DetectionResult containing verified matches and filtered false positives
 */
export function detectPii(
  text: string,
  config: SanitizationConfig
): DetectionResult {
  const startTime = performance.now();
  const candidates: PiiMatch[] = [];
  const falsePositiveDetails: FalsePositiveDetail[] = [];
  let matchCounter = 0;

  if (!text || text.trim().length === 0) {
    return {
      matches: [],
      falsePositivesCount: 0,
      falsePositiveDetails: [],
      categoryCounts: {
        EMAIL: 0,
        PHONE: 0,
        IP_ADDRESS: 0,
        IN_PAN: 0,
        IN_AADHAAR: 0,
        CREDIT_CARD: 0,
      },
      totalEntities: 0,
      processingTimeMs: 0,
    };
  }

  // --- 1. EMAIL DETECTION ---
  if (config.enabledCategories.EMAIL) {
    EMAIL_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = EMAIL_REGEX.exec(text)) !== null) {
      const raw = m[0];
      const start = m.index;
      const end = start + raw.length;

      if (isValidEmail(raw)) {
        candidates.push({
          id: `match-${++matchCounter}`,
          category: 'EMAIL',
          rawText: raw,
          normalizedValue: raw.toLowerCase().trim(),
          start,
          end,
          validationProof: 'RFC-5322 Syntax Valid • Standard TLD',
        });
      } else {
        falsePositiveDetails.push({
          category: 'EMAIL',
          rawCandidate: raw,
          start,
          end,
          reason: 'Invalid email syntax or non-compliant TLD',
        });
      }
    }
  }

  // --- 2. CREDIT CARD DETECTION ---
  if (config.enabledCategories.CREDIT_CARD) {
    CARD_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = CARD_REGEX.exec(text)) !== null) {
      const matchFull = m[0];
      const digitPartMatch = matchFull.match(CARD_DIGIT_BOUND_REGEX);
      if (!digitPartMatch) continue;

      const raw = digitPartMatch[0];
      const offsetWithinMatch = matchFull.indexOf(raw);
      const start = m.index + offsetWithinMatch;
      const end = start + raw.length;

      const digits = raw.replace(/[\s-]/g, '');
      if (digits.length >= 13 && digits.length <= 19) {
        const passesLuhn = isValidLuhn(raw);
        if (passesLuhn) {
          candidates.push({
            id: `match-${++matchCounter}`,
            category: 'CREDIT_CARD',
            rawText: raw,
            normalizedValue: digits,
            start,
            end,
            validationProof: `Luhn Mod-10 Checksum: PASS (${digits.length} digits)`,
          });
        } else if (config.strictLuhn) {
          falsePositiveDetails.push({
            category: 'CREDIT_CARD',
            rawCandidate: raw,
            start,
            end,
            reason: `Failed Luhn Mod-10 checksum (${digits.length}-digit sequence/order ID)`,
          });
        } else {
          candidates.push({
            id: `match-${++matchCounter}`,
            category: 'CREDIT_CARD',
            rawText: raw,
            normalizedValue: digits,
            start,
            end,
            validationProof: 'Card Number Pattern (Lenient mode, Luhn skipped)',
          });
        }
      }
    }
  }

  // --- 3. INDIAN AADHAAR DETECTION ---
  if (config.enabledCategories.IN_AADHAAR) {
    AADHAAR_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = AADHAAR_REGEX.exec(text)) !== null) {
      const raw = m[1];
      const matchFull = m[0];
      const offsetWithinMatch = matchFull.indexOf(raw);
      const start = m.index + offsetWithinMatch;
      const end = start + raw.length;

      const digits = raw.replace(/[\s-]/g, '');
      if (digits.length === 12) {
        const passesVerhoeff = isValidVerhoeff(raw);
        if (passesVerhoeff) {
          candidates.push({
            id: `match-${++matchCounter}`,
            category: 'IN_AADHAAR',
            rawText: raw,
            normalizedValue: digits,
            start,
            end,
            validationProof: 'Verhoeff D5 Checksum: PASS • UIDAI Structure Valid',
          });
        } else if (config.strictVerhoeff) {
          falsePositiveDetails.push({
            category: 'IN_AADHAAR',
            rawCandidate: raw,
            start,
            end,
            reason: 'Failed Verhoeff D5 dihedral checksum',
          });
        } else {
          candidates.push({
            id: `match-${++matchCounter}`,
            category: 'IN_AADHAAR',
            rawText: raw,
            normalizedValue: digits,
            start,
            end,
            validationProof: '12-digit Aadhaar Structure (Verhoeff relaxed)',
          });
        }
      }
    }
  }

  // --- 4. INDIAN PAN (PERMANENT ACCOUNT NUMBER) DETECTION ---
  if (config.enabledCategories.IN_PAN) {
    PAN_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = PAN_REGEX.exec(text)) !== null) {
      const raw = m[0];
      const upper = raw.toUpperCase();
      const start = m.index;
      const end = start + raw.length;

      if (isValidPan(upper)) {
        const holderDesc = getPanHolderDescription(upper);
        candidates.push({
          id: `match-${++matchCounter}`,
          category: 'IN_PAN',
          rawText: raw,
          normalizedValue: upper,
          start,
          end,
          validationProof: `Valid Income Tax PAN • Holder: ${holderDesc}`,
        });
      }
    }
  }

  // --- 5. IP ADDRESS DETECTION (IPv4 & IPv6) ---
  if (config.enabledCategories.IP_ADDRESS) {
    IPV4_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = IPV4_REGEX.exec(text)) !== null) {
      const raw = m[1];
      const start = m.index;
      const end = start + raw.length;

      if (isValidIpv4(raw)) {
        candidates.push({
          id: `match-${++matchCounter}`,
          category: 'IP_ADDRESS',
          rawText: raw,
          normalizedValue: raw.trim(),
          start,
          end,
          validationProof: 'Valid IPv4 Address • All octets 0–255',
        });
      } else {
        falsePositiveDetails.push({
          category: 'IP_ADDRESS',
          rawCandidate: raw,
          start,
          end,
          reason: 'Octet out of bounds (> 255) or invalid leading zeros',
        });
      }
    }

    IPV6_REGEX.lastIndex = 0;
    while ((m = IPV6_REGEX.exec(text)) !== null) {
      const raw = m[0];
      const start = m.index;
      const end = start + raw.length;

      if (isValidIpv6(raw)) {
        candidates.push({
          id: `match-${++matchCounter}`,
          category: 'IP_ADDRESS',
          rawText: raw,
          normalizedValue: raw.toLowerCase().trim(),
          start,
          end,
          validationProof: 'Valid RFC-compliant IPv6 Address',
        });
      }
    }
  }

  // --- 6. PHONE NUMBER DETECTION ---
  if (config.enabledCategories.PHONE) {
    PHONE_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = PHONE_REGEX.exec(text)) !== null) {
      const raw = m[0].trim();
      const start = m.index;
      const end = start + raw.length;

      const digitsOnly = raw.replace(/\D/g, '');
      if (digitsOnly.length < 10 || digitsOnly.length > 15) continue;

      if (isValidPhone(raw)) {
        candidates.push({
          id: `match-${++matchCounter}`,
          category: 'PHONE',
          rawText: raw,
          normalizedValue: digitsOnly,
          start,
          end,
          validationProof: 'Standard Phone Structure (E.164 / Indian / US format)',
        });
      } else {
        falsePositiveDetails.push({
          category: 'PHONE',
          rawCandidate: raw,
          start,
          end,
          reason: 'Invalid digit length or structural phone constraints',
        });
      }
    }
  }

  // Deterministic overlap resolution
  const resolvedMatches = resolveOverlaps(candidates);

  // Category counts
  const categoryCounts: Record<PiiCategory, number> = {
    EMAIL: 0,
    PHONE: 0,
    IP_ADDRESS: 0,
    IN_PAN: 0,
    IN_AADHAAR: 0,
    CREDIT_CARD: 0,
  };

  for (const match of resolvedMatches) {
    categoryCounts[match.category]++;
  }

  const processingTimeMs = Math.round((performance.now() - startTime) * 100) / 100;

  return {
    matches: resolvedMatches,
    falsePositivesCount: falsePositiveDetails.length,
    falsePositiveDetails,
    categoryCounts,
    totalEntities: resolvedMatches.length,
    processingTimeMs,
  };
}
