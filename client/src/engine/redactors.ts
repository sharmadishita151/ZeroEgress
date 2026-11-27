import { PiiCategory, RedactionMode, SanitizationConfig } from '@shared/schemas';
import { PiiMatch } from './detectors';

export interface PseudonymMappingEntry {
  category: PiiCategory;
  rawValue: string;
  normalizedValue: string;
  token: string;
  occurrenceCount: number;
}

export interface RedactionResult {
  sanitizedText: string;
  sessionPseudonymRegistry: PseudonymMappingEntry[];
}

/**
 * Transforms a single PII match into its redacted representation.
 */
export function formatRedactedToken(
  match: PiiMatch,
  mode: RedactionMode,
  config: SanitizationConfig,
  pseudonymRegistryMap: Map<string, string>,
  pseudonymCounters: Record<PiiCategory, number>,
  registryEntries: Map<string, PseudonymMappingEntry>
): string {
  const { category, rawText, normalizedValue } = match;

  if (mode === 'FULL_MASK') {
    if (config.fullMaskStyle === 'UNIFORM_BLOCK') {
      return '[REDACTED]';
    }
    const prefix = config.customPrefixMap[category] || category;
    return `[REDACTED_${prefix}]`;
  }

  if (mode === 'PARTIAL_MASK') {
    switch (category) {
      case 'CREDIT_CARD': {
        const digits = rawText.replace(/[\s-]/g, '');
        const last4 = digits.slice(-4);
        return `XXXX-XXXX-XXXX-${last4}`;
      }
      case 'IN_AADHAAR': {
        const digits = rawText.replace(/[\s-]/g, '');
        const last4 = digits.slice(-4);
        return `XXXX-XXXX-${last4}`;
      }
      case 'IN_PAN': {
        const clean = rawText.toUpperCase().trim();
        if (clean.length === 10) {
          // Retains first 3 and last 2 characters (e.g. ABCXXXX89Z)
          const first3 = clean.slice(0, 3);
          const last2 = clean.slice(-2);
          return `${first3}XXXXX${last2}`;
        }
        return `PAN-XXXX`;
      }
      case 'EMAIL': {
        const parts = rawText.split('@');
        if (parts.length === 2) {
          const local = parts[0];
          const domain = parts[1];
          const firstChar = local.charAt(0) || 'u';
          return `${firstChar}***@${domain}`;
        }
        return `***@domain.com`;
      }
      case 'PHONE': {
        const digits = rawText.replace(/\D/g, '');
        const last4 = digits.slice(-4);
        if (rawText.includes('+91') || (digits.length === 12 && digits.startsWith('91'))) {
          return `+91-XXXXXX${last4}`;
        }
        return `XXX-XXX-${last4}`;
      }
      case 'IP_ADDRESS': {
        if (rawText.includes(':')) {
          // IPv6: preserve first segment
          const segments = rawText.split(':');
          return `${segments[0] || 'fe80'}:****:****:****`;
        }
        // IPv4: retains first two octets
        const octets = rawText.split('.');
        if (octets.length === 4) {
          return `${octets[0]}.${octets[1]}.XXX.XXX`;
        }
        return `XXX.XXX.XXX.XXX`;
      }
    }
  }

  if (mode === 'PSEUDONYMIZE') {
    // Key by category + normalized value to guarantee referential consistency
    const registryKey = `${category}::${normalizedValue}`;
    let token = pseudonymRegistryMap.get(registryKey);

    if (!token) {
      pseudonymCounters[category] = (pseudonymCounters[category] || 0) + 1;
      const indexStr = String(pseudonymCounters[category]).padStart(2, '0');
      const prefix = config.customPrefixMap[category] || category;
      token = `${prefix}_${indexStr}`;
      pseudonymRegistryMap.set(registryKey, token);

      registryEntries.set(registryKey, {
        category,
        rawValue: rawText,
        normalizedValue,
        token,
        occurrenceCount: 1,
      });
    } else {
      const entry = registryEntries.get(registryKey);
      if (entry) {
        entry.occurrenceCount += 1;
      }
    }

    return token;
  }

  return '[REDACTED]';
}

/**
 * Applies deterministic redactions across raw input text based on detected spans.
 */
export function applyRedaction(
  originalText: string,
  matches: PiiMatch[],
  config: SanitizationConfig,
  existingRegistryMap?: Map<string, string>,
  existingCounters?: Record<PiiCategory, number>,
  existingEntries?: Map<string, PseudonymMappingEntry>
): RedactionResult {
  if (!originalText || matches.length === 0) {
    return {
      sanitizedText: originalText,
      sessionPseudonymRegistry: existingEntries ? Array.from(existingEntries.values()) : [],
    };
  }

  const pseudonymRegistryMap = existingRegistryMap || new Map<string, string>();
  const pseudonymCounters = existingCounters || ({
    EMAIL: 0,
    PHONE: 0,
    IP_ADDRESS: 0,
    IN_PAN: 0,
    IN_AADHAAR: 0,
    CREDIT_CARD: 0,
  } as Record<PiiCategory, number>);
  const registryEntries = existingEntries || new Map<string, PseudonymMappingEntry>();

  // Ensure matches are sorted by start ascending
  const sortedMatches = [...matches].sort((a, b) => a.start - b.start);

  let result = '';
  let cursor = 0;

  for (const match of sortedMatches) {
    // Append untouched text before match
    if (match.start > cursor) {
      result += originalText.slice(cursor, match.start);
    }

    // Replace match span with redacted representation
    const replacement = formatRedactedToken(
      match,
      config.mode,
      config,
      pseudonymRegistryMap,
      pseudonymCounters,
      registryEntries
    );

    result += replacement;
    cursor = match.end;
  }

  // Append remaining text after last match
  if (cursor < originalText.length) {
    result += originalText.slice(cursor);
  }

  return {
    sanitizedText: result,
    sessionPseudonymRegistry: Array.from(registryEntries.values()),
  };
}
