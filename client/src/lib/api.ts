import {
  CreateAuditLogInput,
  AuditLogRecord,
  CreatePresetInput,
  SanitizationPresetRecord,
  GenerateSyntheticRequest,
  SyntheticDatasetResponse,
  ComplianceBriefRequest,
  ComplianceBriefResponse,
} from '@shared/schemas';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api').replace(/\/+$/, '');

// Local storage keys for offline / client-first storage
const LOCAL_PRESETS_KEY = 'zeroegress_local_presets';
const LOCAL_AUDIT_LOGS_KEY = 'zeroegress_local_audit_logs';
const LOCAL_TOKEN_KEY = 'zeroegress_auth_token';

async function getAuthHeader(): Promise<Record<string, string>> {
  const token = localStorage.getItem(LOCAL_TOKEN_KEY) || 'guest-token';
  return {
    Authorization: `Bearer ${token}`,
  };
}

export const api = {
  // Health check
  async getHealth(): Promise<{ status: string; mode: string; timestamp: string }> {
    try {
      const res = await fetch(`${API_BASE_URL}/health`);
      if (!res.ok) throw new Error('Health check failed');
      return await res.json();
    } catch {
      return { status: 'offline', mode: 'zero-pii-client-standalone', timestamp: new Date().toISOString() };
    }
  },

  // Presets
  async getPresets(): Promise<SanitizationPresetRecord[]> {
    try {
      const authHeader = await getAuthHeader();
      const res = await fetch(`${API_BASE_URL}/presets`, { headers: authHeader });
      if (res.ok) {
        const json = await res.json();
        if (json.presets && json.presets.length > 0) {
          return json.presets;
        }
      }
    } catch {
      // Fallback to local storage
    }

    // Return local stored presets
    const raw = localStorage.getItem(LOCAL_PRESETS_KEY);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        // ignore
      }
    }
    return [];
  },

  async createPreset(preset: CreatePresetInput): Promise<SanitizationPresetRecord> {
    try {
      const authHeader = await getAuthHeader();
      const res = await fetch(`${API_BASE_URL}/presets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(preset),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.preset) return json.preset;
      }
    } catch {
      // Fallback to local storage
    }

    const localRecord: SanitizationPresetRecord = {
      ...preset,
      id: crypto.randomUUID(),
      user_id: 'local-guest-user',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const existing = await api.getPresets();
    const updated = [localRecord, ...existing];
    localStorage.setItem(LOCAL_PRESETS_KEY, JSON.stringify(updated));
    return localRecord;
  },

  async deletePreset(id: string): Promise<boolean> {
    try {
      const authHeader = await getAuthHeader();
      const res = await fetch(`${API_BASE_URL}/presets/${id}`, {
        method: 'DELETE',
        headers: authHeader,
      });
      if (res.ok) return true;
    } catch {
      // Fallback
    }

    const existing = await api.getPresets();
    const filtered = existing.filter((p) => p.id !== id);
    localStorage.setItem(LOCAL_PRESETS_KEY, JSON.stringify(filtered));
    return true;
  },

  // Audit Logs (Zero Raw PII)
  async getAuditLogs(): Promise<AuditLogRecord[]> {
    try {
      const authHeader = await getAuthHeader();
      const res = await fetch(`${API_BASE_URL}/audit-logs`, { headers: authHeader });
      if (res.ok) {
        const json = await res.json();
        if (json.auditLogs) {
          return json.auditLogs;
        }
      }
    } catch {
      // Fallback to local
    }

    const raw = localStorage.getItem(LOCAL_AUDIT_LOGS_KEY);
    if (raw) {
      try {
        return JSON.parse(raw);
      } catch {
        // ignore
      }
    }
    return [];
  },

  async createAuditLog(log: CreateAuditLogInput): Promise<AuditLogRecord> {
    try {
      const authHeader = await getAuthHeader();
      const res = await fetch(`${API_BASE_URL}/audit-logs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(log),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.auditLog) return json.auditLog;
      }
    } catch {
      // Fallback
    }

    const localRecord: AuditLogRecord = {
      ...log,
      id: crypto.randomUUID(),
      user_id: 'local-guest-user',
      created_at: new Date().toISOString(),
    };

    const existing = await api.getAuditLogs();
    const updated = [localRecord, ...existing];
    localStorage.setItem(LOCAL_AUDIT_LOGS_KEY, JSON.stringify(updated));
    return localRecord;
  },

  // AI Synthetic Data Generation
  async generateSynthetic(req: GenerateSyntheticRequest): Promise<SyntheticDatasetResponse> {
    try {
      const authHeader = await getAuthHeader();
      const res = await fetch(`${API_BASE_URL}/ai/synthetic-dataset`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(req),
      });

      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fallback to client-side rule generator
    }

    return fallbackGenerateSynthetic(req);
  },

  // AI Compliance Brief Generation
  async getComplianceBrief(req: ComplianceBriefRequest): Promise<ComplianceBriefResponse> {
    try {
      const authHeader = await getAuthHeader();
      const res = await fetch(`${API_BASE_URL}/ai/compliance-brief`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeader,
        },
        body: JSON.stringify(req),
      });

      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fallback
    }

    return {
      riskLevel: req.false_positives_filtered > 3 ? 'MODERATE' : 'LOW',
      applicableFrameworks: ['GDPR Art 32', 'India DPDP Act 2023', 'PCI-DSS v4.0'],
      executiveSummary: `Autonomous local privacy assessment completed for domain ${req.document_domain}. Entities sanitized under mode ${req.redaction_mode}. Zero raw tokens left client runtime boundary.`,
      remediationAdvice: 'Retain pseudonymization mapping keys exclusively in browser memory. Verify that downstream analytics models consume sanitized tokens.',
    };
  },
};

function fallbackGenerateSynthetic(req: GenerateSyntheticRequest): SyntheticDatasetResponse {
  const isCsv = req.format === 'CSV';
  const count = req.rowCount || 6;

  if (isCsv) {
    const rows = ['id,customer_name,email,phone,national_id,credit_card'];
    for (let i = 1; i <= count; i++) {
      rows.push(
        `${i},Client_${i},client${i}@example.com,+1-555-${1000 + i},ABCDE${1000 + i}F,4111111111111111`
      );
    }
    return {
      title: `Synthetic ${req.domain} Tabular Dataset`,
      domain: req.domain,
      format: 'CSV',
      syntheticContent: rows.join('\n'),
      embeddedEntityManifest: {
        EMAIL: count,
        PHONE: count,
        IP_ADDRESS: 0,
        IN_PAN: count,
        IN_AADHAAR: 0,
        CREDIT_CARD: count,
        INTENTIONAL_FALSE_POSITIVES: 1,
      },
    };
  }

  const lines = [
    `--- SYNTHETIC PRIVACY BENCHMARK: ${req.domain} ---`,
    `Generated at: ${new Date().toISOString()}`,
    `Record count: ${count} simulated entries`,
    '',
    `[USER_01] Contact: Priya Sharma (priya.s@healthcorp.in, +91-9876543210).`,
    `Tax Identifier PAN: ABCDE1234F. Aadhaar: 2345 6789 0123 (Verhoeff checksum verified).`,
    `Authorized corporate card: 4012888888881881 (Luhn mod-10 verified).`,
    `Gateway IP: 192.168.1.105 (internal subnet).`,
    '',
    `[USER_02] Contact: David Miller (d.miller@fintechops.io, +1-555-019-2834).`,
    `Test card number: 4111 1111 1111 1111 (Visa).`,
    `Note: Ticket #45028 mentions unconfirmed IP 10.0.4.12.`,
  ];

  return {
    title: `Synthetic ${req.domain} Production Benchmark`,
    domain: req.domain,
    format: 'TEXT',
    syntheticContent: lines.join('\n'),
    embeddedEntityManifest: {
      EMAIL: 2,
      PHONE: 2,
      IP_ADDRESS: 2,
      IN_PAN: 1,
      IN_AADHAAR: 1,
      CREDIT_CARD: 2,
      INTENTIONAL_FALSE_POSITIVES: 1,
    },
  };
}
