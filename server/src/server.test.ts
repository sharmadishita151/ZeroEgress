import test from 'node:test';
import assert from 'node:assert';
import { privacyFirewall } from './middleware/privacyFirewall.js';

test('Server Privacy Firewall: permits clean aggregate count telemetry', () => {
  const req: any = {
    body: {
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
    },
  };

  let nextCalled = false;
  const res: any = {
    status: (code: number) => {
      assert.fail(`Status called unexpectedly: ${code}`);
    },
  };
  const next = () => {
    nextCalled = true;
  };

  privacyFirewall(req, res, next);
  assert.strictEqual(nextCalled, true, 'Next function should have been called');
});

test('Server Privacy Firewall: blocks rawText with 400 PRIVACY_BOUNDARY_VIOLATION', () => {
  const req: any = {
    body: {
      session_label: 'Leak Test',
      rawText: 'Critical leak: user@example.com credit card 4532015112830366',
      category_counts: { EMAIL: 1 },
    },
  };

  let statusCode = 0;
  let responseJson: any = null;
  const res: any = {
    status: (code: number) => {
      statusCode = code;
      return res;
    },
    json: (payload: any) => {
      responseJson = payload;
      return res;
    },
  };
  const next = () => {
    assert.fail('Next should not be called on rawText payload');
  };

  privacyFirewall(req, res, next);
  assert.strictEqual(statusCode, 400, 'Should return HTTP 400');
  assert.strictEqual(responseJson.error, 'PRIVACY_BOUNDARY_VIOLATION', 'Error should be PRIVACY_BOUNDARY_VIOLATION');
});

test('Server Privacy Firewall: blocks nested raw PII keys (matches, tokens, sanitizedText)', () => {
  for (const forbidden of ['matches', 'tokens', 'sanitizedText', 'fileContent', 'piiValues']) {
    const req: any = {
      body: {
        session: 'Test',
        nested: {
          [forbidden]: 'data',
        },
      },
    };

    let statusCode = 0;
    const res: any = {
      status: (code: number) => {
        statusCode = code;
        return res;
      },
      json: () => res,
    };
    const next = () => {
      assert.fail(`Next called for forbidden key: ${forbidden}`);
    };

    privacyFirewall(req, res, next);
    assert.strictEqual(statusCode, 400, `Key ${forbidden} should be rejected with 400`);
  }
});

test('Server Privacy Firewall: blocks strings exceeding 500 characters', () => {
  const req: any = {
    body: {
      session: 'Overlength String',
      disguisedText: 'A'.repeat(501),
    },
  };

  let statusCode = 0;
  let responseJson: any = null;
  const res: any = {
    status: (code: number) => {
      statusCode = code;
      return res;
    },
    json: (payload: any) => {
      responseJson = payload;
      return res;
    },
  };
  const next = () => {
    assert.fail('Next should not be called for overlength strings');
  };

  privacyFirewall(req, res, next);
  assert.strictEqual(statusCode, 400);
  assert.strictEqual(responseJson.error, 'PRIVACY_BOUNDARY_VIOLATION');
});
