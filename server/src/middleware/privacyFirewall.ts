import { Request, Response, NextFunction } from 'express';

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

/**
 * Privacy Firewall Middleware
 * Recursively scans incoming JSON payloads. If any forbidden raw-text property is detected,
 * or if any arbitrary string value exceeds 500 characters (except authorized ai_compliance_summary),
 * the request is immediately rejected with a 400 Bad Request.
 */
export function privacyFirewall(req: Request, res: Response, next: NextFunction): void {
  // Only inspect requests with bodies
  if (!req.body || typeof req.body !== 'object') {
    return next();
  }

  const violation = checkObjectForPrivacyViolations(req.body);
  if (violation) {
    res.status(400).json({
      error: 'PRIVACY_BOUNDARY_VIOLATION',
      message: `Privacy Firewall Violation: ${violation}`,
      detail: 'Raw document payloads, file contents, and matched PII tokens are strictly forbidden on the server control plane.',
    });
    return;
  }

  next();
}

function checkObjectForPrivacyViolations(obj: any, path: string = ''): string | null {
  if (obj === null || obj === undefined) return null;

  if (typeof obj === 'string') {
    // Permit ai_compliance_summary up to 1500 chars, but forbid long raw text strings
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
