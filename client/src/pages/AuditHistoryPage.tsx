import React, { useState, useEffect } from 'react';
import { AuditLogRecord, ComplianceBriefResponse } from '@shared/schemas';
import { api } from '../lib/api';
import {
  History,
  FileCheck2,
  ShieldCheck,
  Download,
  Clock,
  Sparkles,
} from 'lucide-react';

export const AuditHistoryPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [complianceBriefs, setComplianceBriefs] = useState<Record<string, ComplianceBriefResponse>>({});
  const [loadingBriefId, setLoadingBriefId] = useState<string | null>(null);
  const [errorBriefId, setErrorBriefId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const loadAuditLogs = async () => {
    setIsLoading(true);
    try {
      const data = await api.getAuditLogs();
      setLogs(data);
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestComplianceBrief = async (log: AuditLogRecord) => {
    if (loadingBriefId) return;
    setLoadingBriefId(log.id);
    setErrorBriefId(null);
    setErrorMessage(null);

    try {
      const brief = await api.getComplianceBrief({
        document_domain: log.document_domain,
        redaction_mode: log.redaction_mode,
        category_counts: log.category_counts,
        false_positives_filtered: log.false_positives_filtered,
      });

      setComplianceBriefs((prev) => ({
        ...prev,
        [log.id]: brief,
      }));
    } catch (err: any) {
      setErrorBriefId(log.id);
      setErrorMessage(err.message || 'Unable to generate compliance brief.');
    } finally {
      setLoadingBriefId(null);
    }
  };

  const exportAllLogsJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `zeroegress_anonymized_audit_logs_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-vault-800 pb-5">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Anonymized <span className="text-cyan-400">Compliance & Audit Log</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Strict aggregate telemetry receipts. Encodes zero raw text, zero file contents, and zero matched PII tokens.
            </p>
          </div>
        </div>

        {logs.length > 0 && (
          <button
            type="button"
            onClick={exportAllLogsJson}
            aria-label="Export all anonymized audit receipts as JSON"
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-vault-850 hover:bg-vault-800 border border-vault-700 text-slate-200 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            <span>Export Audit Receipts (.json)</span>
          </button>
        )}
      </div>

      {/* Logs Table / List */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Loading audit receipts...</div>
      ) : logs.length === 0 ? (
        <div className="bg-vault-900/60 border border-vault-800 rounded-2xl p-12 text-center space-y-3">
          <FileCheck2 className="w-10 h-10 text-slate-500 mx-auto" />
          <h3 className="text-base font-bold text-white">No Audit Receipts Recorded Yet</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Run a sanitization pass in the Workbench and click "Record Anonymized Audit Receipt" to track compliance metadata here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {logs.map((log) => {
            const brief = complianceBriefs[log.id];
            const isBriefLoading = loadingBriefId === log.id;

            return (
              <div
                key={log.id}
                className="bg-vault-900/80 border border-vault-800 rounded-2xl p-5 shadow-lg space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-vault-800/80 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                      <span>{log.session_label}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-cyan-950 text-cyan-300 border border-cyan-800/60">
                        {log.file_format}
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center space-x-2">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(log.created_at).toLocaleString()}</span>
                      <span>•</span>
                      <span>Domain: {log.document_domain}</span>
                      <span>•</span>
                      <span>Mode: {log.redaction_mode}</span>
                    </p>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span className="text-xs font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 px-2 py-0.5 rounded-md">
                      {log.total_entities_redacted} Entities Masked
                    </span>

                    <button
                      onClick={() => handleRequestComplianceBrief(log)}
                      disabled={isBriefLoading}
                      className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 transition-all shadow-sm"
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${isBriefLoading ? 'animate-spin' : ''}`} />
                      <span>{isBriefLoading ? 'Assessing...' : 'AI Compliance Brief'}</span>
                    </button>
                  </div>
                </div>

                {/* Aggregate Category Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs font-mono">
                  <div className="bg-vault-950 p-2 rounded-lg border border-vault-800">
                    <span className="text-[10px] text-slate-500 block">EMAILS</span>
                    <span className="font-bold text-slate-200">{log.category_counts.EMAIL}</span>
                  </div>
                  <div className="bg-vault-950 p-2 rounded-lg border border-vault-800">
                    <span className="text-[10px] text-slate-500 block">CARDS</span>
                    <span className="font-bold text-slate-200">{log.category_counts.CREDIT_CARD}</span>
                  </div>
                  <div className="bg-vault-950 p-2 rounded-lg border border-vault-800">
                    <span className="text-[10px] text-slate-500 block">AADHAAR</span>
                    <span className="font-bold text-slate-200">{log.category_counts.IN_AADHAAR}</span>
                  </div>
                  <div className="bg-vault-950 p-2 rounded-lg border border-vault-800">
                    <span className="text-[10px] text-slate-500 block">PAN</span>
                    <span className="font-bold text-slate-200">{log.category_counts.IN_PAN}</span>
                  </div>
                  <div className="bg-vault-950 p-2 rounded-lg border border-vault-800">
                    <span className="text-[10px] text-slate-500 block">PHONES</span>
                    <span className="font-bold text-slate-200">{log.category_counts.PHONE}</span>
                  </div>
                  <div className="bg-vault-950 p-2 rounded-lg border border-vault-800">
                    <span className="text-[10px] text-slate-500 block">FALSE POSITIVES</span>
                    <span className="font-bold text-amber-400">{log.false_positives_filtered}</span>
                  </div>
                </div>

                {/* Inline Error Banner if brief request failed */}
                {errorBriefId === log.id && errorMessage && (
                  <div className="mt-3 p-3 rounded-xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs flex items-center justify-between">
                    <span>{errorMessage}</span>
                    <button
                      onClick={() => handleRequestComplianceBrief(log)}
                      className="px-2 py-1 rounded bg-rose-900/60 hover:bg-rose-800 text-rose-200 text-[10px] font-semibold"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* AI / Local Rules Compliance Brief Card (if fetched) */}
                {brief && (
                  <div className="mt-3 bg-vault-950 border border-cyan-800/40 rounded-xl p-4 space-y-2.5 animate-in fade-in duration-150">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-white flex items-center space-x-1.5">
                          <ShieldCheck className="w-4 h-4 text-cyan-400" />
                          <span>Regulatory Compliance Brief</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                            brief.sourceEngine === 'LOCAL_COMPLIANCE_RULES_ENGINE'
                              ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/80'
                              : 'bg-indigo-950/80 text-indigo-300 border border-indigo-800/80'
                          }`}
                        >
                          {brief.sourceEngine === 'LOCAL_COMPLIANCE_RULES_ENGINE'
                            ? 'Generated via Local Compliance Rules Engine'
                            : 'Powered by Gemini 2.5 Flash'}
                        </span>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          brief.riskLevel === 'LOW'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : brief.riskLevel === 'MODERATE'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : 'bg-rose-950 text-rose-300 border border-rose-800'
                        }`}
                      >
                        Risk Level: {brief.riskLevel}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {brief.executiveSummary}
                    </p>

                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                        Applicable Regulatory Frameworks:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {brief.applicableFrameworks.map((f, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded bg-vault-900 border border-vault-700 text-slate-300 font-mono text-[10px]"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-1 text-[11px] text-slate-400 border-t border-vault-800">
                      <span className="text-cyan-300 font-semibold">Remediation Note:</span>{' '}
                      {brief.remediationAdvice}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
