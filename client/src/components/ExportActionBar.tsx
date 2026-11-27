import React, { useState } from 'react';
import {
  Download,
  Copy,
  Check,
  ShieldCheck,
  FileCheck,
  Save,
} from 'lucide-react';
import { CreateAuditLogInput, DocumentDomain, RedactionMode } from '@shared/schemas';
import { api } from '../lib/api';

interface ExportActionBarProps {
  sanitizedContent: string;
  originalFileName?: string;
  isCsv: boolean;
  totalEntities: number;
  falsePositivesCount: number;
  categoryCounts: Record<string, number>;
  processingTimeMs: number;
  redactionMode: RedactionMode;
  domain: DocumentDomain;
}

export const ExportActionBar: React.FC<ExportActionBarProps> = ({
  sanitizedContent,
  originalFileName,
  isCsv,
  totalEntities,
  falsePositivesCount,
  categoryCounts,
  processingTimeMs,
  redactionMode,
  domain,
}) => {
  const [copied, setCopied] = useState(false);
  const [savedReceipt, setSavedReceipt] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // 1-Click Download (.txt or .csv via browser memory Blob)
  const handleDownload = () => {
    if (!sanitizedContent) return;

    const baseName = originalFileName
      ? originalFileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '_')
      : 'document';
    const extension = isCsv ? 'csv' : 'txt';
    const targetFilename = `sanitized_${baseName}.${extension}`;

    const blob = new Blob([sanitizedContent], {
      type: isCsv ? 'text/csv;charset=utf-8;' : 'text/plain;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', targetFilename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  // Copy Sanitized Text to Clipboard
  const handleCopy = async () => {
    if (!sanitizedContent) return;
    try {
      await navigator.clipboard.writeText(sanitizedContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert('Clipboard copy failed. Please copy manually.');
    }
  };

  // Save Anonymized Audit Receipt (strictly sends aggregate counts, ZERO raw text)
  const handleSaveAuditReceipt = async () => {
    if (isSaving || savedReceipt) return;
    setIsSaving(true);

    try {
      const payload: CreateAuditLogInput = {
        session_label: `Sanitization Run — ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
        document_domain: domain,
        file_format: isCsv ? 'CSV' : 'TEXT',
        redaction_mode: redactionMode,
        total_characters: sanitizedContent.length,
        total_entities_redacted: totalEntities,
        false_positives_filtered: falsePositivesCount,
        category_counts: {
          EMAIL: categoryCounts.EMAIL || 0,
          PHONE: categoryCounts.PHONE || 0,
          IP_ADDRESS: categoryCounts.IP_ADDRESS || 0,
          IN_PAN: categoryCounts.IN_PAN || 0,
          IN_AADHAAR: categoryCounts.IN_AADHAAR || 0,
          CREDIT_CARD: categoryCounts.CREDIT_CARD || 0,
        },
        processing_time_ms: processingTimeMs,
      };

      await api.createAuditLog(payload);
      setSavedReceipt(true);
      setTimeout(() => setSavedReceipt(false), 4000);
    } catch (err: any) {
      alert(`Could not save audit receipt: ${err.message || 'Error'}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section aria-labelledby="export-actions-heading" className="bg-vault-900/90 border border-vault-800 rounded-2xl p-4 shadow-xl flex flex-wrap items-center justify-between gap-4">
      <h2 id="export-actions-heading" className="sr-only">Document Export and Audit Actions</h2>

      {/* Zero Network Leakage Guarantee Status */}
      <div
        role="status"
        aria-live="polite"
        className="flex items-center space-x-2 text-xs font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-3 py-1.5 rounded-xl"
      >
        <ShieldCheck className="w-4 h-4 flex-shrink-0 text-emerald-400" aria-hidden="true" />
        <span>Client-Side Sandbox: 0 Outbound PII Bytes Guaranteed</span>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2.5 ml-auto">
        {/* Copy Sanitized Text */}
        <button
          type="button"
          onClick={handleCopy}
          disabled={!sanitizedContent}
          aria-label={copied ? 'Sanitized text copied to clipboard' : 'Copy sanitized clean text to clipboard'}
          className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-vault-850 hover:bg-vault-800 disabled:opacity-40 disabled:hover:bg-vault-850 border border-vault-700 text-slate-200 hover:text-cyan-300 transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span className="text-emerald-400">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              <span>Copy Clean Text</span>
            </>
          )}
        </button>

        {/* Save Anonymized Audit Receipt */}
        <button
          type="button"
          onClick={handleSaveAuditReceipt}
          disabled={!sanitizedContent || isSaving}
          aria-label={savedReceipt ? 'Anonymized receipt recorded' : 'Record anonymized audit receipt to control plane'}
          className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-vault-850 hover:bg-vault-800 disabled:opacity-40 border border-vault-700 text-slate-200 hover:text-cyan-300 transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
        >
          {savedReceipt ? (
            <>
              <FileCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span className="text-emerald-400">Receipt Recorded</span>
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              <span>{isSaving ? 'Recording...' : 'Record Audit Receipt'}</span>
            </>
          )}
        </button>

        {/* 1-Click Download Sanitized File */}
        <button
          type="button"
          onClick={handleDownload}
          disabled={!sanitizedContent}
          aria-label={`Download sanitized document as ${isCsv ? 'CSV' : 'text'} file`}
          className="flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-vault-950 transition-all shadow-[0_0_20px_rgba(6,182,212,0.25)] hover:shadow-[0_0_25px_rgba(6,182,212,0.4)] focus:outline-none focus:ring-2 focus:ring-cyan-300"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Download Sanitized {isCsv ? '.csv' : '.txt'}</span>
        </button>
      </div>
    </section>
  );
};
