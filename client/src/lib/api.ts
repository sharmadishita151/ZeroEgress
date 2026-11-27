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
import { supabase } from './supabase';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api').replace(/\/+$/, '');

// Local storage fallback keys for offline / unauthenticated workbench runs
const LOCAL_PRESETS_KEY = 'zeroegress_local_presets';
const LOCAL_AUDIT_LOGS_KEY = 'zeroegress_local_audit_logs';

async function getAuthHeader(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  if (data?.session?.access_token) {
    return {
      Authorization: `Bearer ${data.session.access_token}`,
    };
  }
  return {};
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
      if (authHeader.Authorization) {
        const res = await fetch(`${API_BASE_URL}/presets`, { headers: authHeader });
        if (res.ok) {
          const json = await res.json();
          return json.presets || [];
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
      if (authHeader.Authorization) {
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
          return json.preset;
        }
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
      if (authHeader.Authorization) {
        const res = await fetch(`${API_BASE_URL}/presets/${id}`, {
          method: 'DELETE',
          headers: authHeader,
        });
        if (res.ok) return true;
      }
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
      if (authHeader.Authorization) {
        const res = await fetch(`${API_BASE_URL}/audit-logs`, { headers: authHeader });
        if (res.ok) {
          const json = await res.json();
          return json.auditLogs || [];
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

  async createAuditLog(payload: CreateAuditLogInput): Promise<AuditLogRecord> {
    try {
      const authHeader = await getAuthHeader();
      if (authHeader.Authorization) {
        const res = await fetch(`${API_BASE_URL}/audit-logs`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeader,
          },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const json = await res.json();
          return json.auditLog;
        }
      }
    } catch {
      // Fallback to local storage
    }

    const localRecord: AuditLogRecord = {
      ...payload,
      id: crypto.randomUUID(),
      user_id: 'local-guest-user',
      created_at: new Date().toISOString(),
    };

    const existing = await api.getAuditLogs();
    const updated = [localRecord, ...existing];
    localStorage.setItem(LOCAL_AUDIT_LOGS_KEY, JSON.stringify(updated));
    return localRecord;
  },

  // AI Synthetic Test Data Generator
  async generateSynthetic(params: GenerateSyntheticRequest): Promise<SyntheticDatasetResponse> {
    const authHeader = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/ai/generate-synthetic`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || `Synthetic generation failed (${res.status})`);
    }

    return await res.json();
  },

  // AI Compliance Brief
  async getComplianceBrief(params: ComplianceBriefRequest): Promise<ComplianceBriefResponse> {
    const authHeader = await getAuthHeader();
    const res = await fetch(`${API_BASE_URL}/ai/compliance-brief`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
      },
      body: JSON.stringify(params),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || `Compliance brief failed (${res.status})`);
    }

    return await res.json();
  },
};
