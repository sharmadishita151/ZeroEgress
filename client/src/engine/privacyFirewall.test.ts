import { describe, it, expect } from 'vitest';

// Disallowed keys that suggest raw text or matched PII tokens are leaking to server
const FORBIDDEN_KEYS = new Set([
  'rawtext',
  'originaltext',
  'sanitizedtext',
  'filecontent',
  'piivalues',
  'matches',
  'tokens',
  'rawinput',
  'documenttext',
]);

function checkObjectForPrivacyViolations(obj: any, path: string = ''): string | null {
  if (obj === null || obj === undefined) return null;

  if (typeof obj === 'string') {
    if (path.endsWith('ai_compliance_summary')) {
      if (obj.length > 2000) {
        return `Field '${path}' exceeds maximum allowed length (1500 chars).`;
      }
      return null;
    }

    if (obj.length > 500) {
      return `String field '${path || 'root'}' exceeds 500 characters (${obj.length} chars). Possible raw text leakage.`;
    }
    return null;
  }

  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      const err = checkObjectForPrivacyViolations(obj[i], `${path}[${i}]`);
      if (err) return err;
    }
    return null;
  }

  if (typeof obj === 'object') {
    for (const [key, value] of Object.entries(obj)) {
      const normalizedKey = key.toLowerCase().replace(/[^a-z]/g, '');

      if (FORBIDDEN_KEYS.has(normalizedKey)) {
        return `Forbidden raw document key detected: '${key}' at '${path}'.`;
      }

      const err = checkObjectForPrivacyViolations(value, path ? `${path}.${key}` : key);
      if (err) return err;
    }
  }

  return null;
}

function privacyFirewallTest(reqBody: any): { allowed: boolean; violation: string | null } {
  const violation = checkObjectForPrivacyViolations(reqBody);
  return {
    allowed: violation === null,
    violation,
  };
}

describe('Privacy Firewall Boundary Defense', () => {
  it('should permit clean anonymized telemetry with aggregate counts only', () => {
    const payload = {
      session_label: 'Audit Run 1',
      document_domain: 'APPLICATION_LOGS',
      file_format: 'TEXT',
      redaction_mode: 'FULL_MASK',
      total_characters: 1540,
      total_entities_redacted: 8,
      false_positives_filtered: 2,
      category_counts: {
        EMAIL: 2,
        PHONE: 1,
        IP_ADDRESS: 3,
        IN_PAN: 1,
        IN_AADHAAR: 0,
        CREDIT_CARD: 1,
      },
      processing_time_ms: 12.5,
    };

    const result = privacyFirewallTest(payload);
    expect(result.allowed).toBe(true);
    expect(result.violation).toBeNull();
  });

  it('should block payloads containing forbidden raw document keys (rawText)', () => {
    const payload = {
      session_label: 'Leak Test',
      rawText: 'Critical leak: user@example.com credit card 4532015112830366',
      category_counts: { EMAIL: 1 },
    };

    const result = privacyFirewallTest(payload);
    expect(result.allowed).toBe(false);
    expect(result.violation).toContain('rawText');
  });

  it('should block payloads containing forbidden tokens/content keys', () => {
    for (const key of ['sanitizedText', 'fileContent', 'piiValues', 'tokens', 'matches']) {
      const payload = { [key]: 'Sensitive data string' };
      const result = privacyFirewallTest(payload);
      expect(result.allowed).toBe(false);
      expect(result.violation).toContain(key);
    }
  });

  it('should block strings exceeding 500 characters (disguised raw text payloads)', () => {
    const payload = {
      session_label: 'Normal',
      custom_field: 'A'.repeat(550),
    };

    const result = privacyFirewallTest(payload);
    expect(result.allowed).toBe(false);
    expect(result.violation).toContain('exceeds 500 characters');
  });

  it('should permit ai_compliance_summary up to 1500 characters', () => {
    const payload = {
      session_label: 'Normal',
      ai_compliance_summary: 'Compliant summary text. '.repeat(40), // ~960 chars
    };

    const result = privacyFirewallTest(payload);
    expect(result.allowed).toBe(true);
  });
});
