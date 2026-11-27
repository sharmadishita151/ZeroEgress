import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DocumentDomain,
  SyntheticDatasetResponse,
} from '@shared/schemas';
import { api } from '../lib/api';
import {
  Sparkles,
  ArrowRight,
  Download,
  Copy,
  Check,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

export const SyntheticLabPage: React.FC = () => {
  const navigate = useNavigate();
  const [domain, setDomain] = useState<DocumentDomain>('APPLICATION_LOGS');
  const [format, setFormat] = useState<'TEXT' | 'CSV'>('TEXT');
  const [rowCount, setRowCount] = useState<number>(8);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedData, setGeneratedData] = useState<SyntheticDatasetResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const response = await api.generateSynthetic({
        domain,
        format,
        rowCount,
      });
      setGeneratedData(response);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate synthetic data.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoadIntoWorkbench = () => {
    if (!generatedData) return;
    // Store in session storage so Workbench can load it directly
    sessionStorage.setItem('zeroegress_synthetic_load', JSON.stringify({
      content: generatedData.syntheticContent,
      format: generatedData.format,
      domain: generatedData.domain,
      name: `synthetic_${generatedData.domain.toLowerCase()}.${generatedData.format.toLowerCase()}`,
    }));
    navigate('/');
  };

  const handleCopy = async () => {
    if (!generatedData) return;
    await navigator.clipboard.writeText(generatedData.syntheticContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!generatedData) return;
    const blob = new Blob([generatedData.syntheticContent], {
      type: generatedData.format === 'CSV' ? 'text/csv' : 'text/plain',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `synthetic_${generatedData.domain.toLowerCase()}.${generatedData.format.toLowerCase()}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Page Header */}
      <div className="border-b border-vault-800 pb-5">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              AI Synthetic <span className="text-cyan-400">Test Lab</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Powered by Google Gemini (<span className="text-cyan-300 font-mono">gemini-2.5-flash</span>) with structured schemas.
              Generates mathematically realistic dummy PII (Luhn-valid test cards, Verhoeff-valid Aadhaar, PAN grammar) + non-PII noise.
            </p>
          </div>
        </div>
      </div>

      {/* Generator Controls Card */}
      <div className="bg-vault-900/80 border border-vault-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Target Domain */}
          <div>
            <label htmlFor="synthetic-domain" className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1.5">
              Document Domain
            </label>
            <select
              id="synthetic-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value as DocumentDomain)}
              className="w-full bg-vault-950 border border-vault-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              <option value="APPLICATION_LOGS">Application Error Logs</option>
              <option value="SUPPORT_TICKETS">Customer Support Tickets</option>
              <option value="HR_RESUMES">HR Candidate Resumes</option>
              <option value="CLINICAL_NOTES">Clinical & Medical Notes</option>
              <option value="TABULAR_CSV">Tabular CSV Export</option>
            </select>
          </div>

          {/* Format */}
          <div>
            <span id="synthetic-format-label" className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1.5">
              Output Format
            </span>
            <div role="radiogroup" aria-labelledby="synthetic-format-label" className="grid grid-cols-2 gap-2">
              <button
                type="button"
                role="radio"
                aria-checked={format === 'TEXT'}
                onClick={() => setFormat('TEXT')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                  format === 'TEXT'
                    ? 'bg-cyan-950/60 border-cyan-500/80 text-cyan-300 ring-1 ring-cyan-500'
                    : 'bg-vault-950 border-vault-700/80 text-slate-400 hover:text-white'
                }`}
              >
                Free Text / Log
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={format === 'CSV'}
                onClick={() => setFormat('CSV')}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                  format === 'CSV'
                    ? 'bg-cyan-950/60 border-cyan-500/80 text-cyan-300 ring-1 ring-cyan-500'
                    : 'bg-vault-950 border-vault-700/80 text-slate-400 hover:text-white'
                }`}
              >
                RFC-4180 CSV
              </button>
            </div>
          </div>

          {/* Row Count */}
          <div>
            <label htmlFor="synthetic-row-count-slider" className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-1.5">
              Record Count: <span className="text-cyan-400 font-mono">{rowCount}</span>
            </label>
            <input
              id="synthetic-row-count-slider"
              type="range"
              min="3"
              max="20"
              value={rowCount}
              aria-valuemin={3}
              aria-valuemax={20}
              aria-valuenow={rowCount}
              aria-label={`Select record count between 3 and 20: currently ${rowCount}`}
              onChange={(e) => setRowCount(parseInt(e.target.value, 10))}
              className="w-full accent-cyan-400 bg-vault-950 mt-2 focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1" aria-hidden="true">
              <span>3 records</span>
              <span>12 records</span>
              <span>20 records</span>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-rose-950/40 border border-rose-800/60 text-rose-300 p-3 rounded-xl text-xs flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="pt-2 flex items-center justify-between border-t border-vault-800">
          <p className="text-[11px] text-slate-400 flex items-center space-x-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Safe Synthetic Data: strictly fictional names, RFC 2606 domains, and test prefixes.</span>
          </p>

          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-vault-950 transition-all shadow-[0_0_20px_rgba(6,182,212,0.25)] hover:shadow-[0_0_25px_rgba(6,182,212,0.4)]"
          >
            <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'Synthesizing Dataset...' : 'Generate Synthetic Dataset'}</span>
          </button>
        </div>
      </div>

      {/* Generated Dataset Preview & Manifest */}
      {generatedData && (
        <div className="bg-vault-900/90 border border-vault-800 rounded-2xl p-5 shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-vault-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-white flex flex-wrap items-center gap-2">
                <span>{generatedData.title}</span>
                <span className="px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-mono text-xs">
                  {generatedData.format}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                    generatedData.sourceEngine === 'LOCAL_SYNTHETIC_ENGINE'
                      ? 'bg-cyan-950/80 text-cyan-300 border border-cyan-800/80'
                      : 'bg-indigo-950/80 text-indigo-300 border border-indigo-800/80'
                  }`}
                >
                  {generatedData.sourceEngine === 'LOCAL_SYNTHETIC_ENGINE'
                    ? 'Generated via Local Synthetic Engine'
                    : 'Powered by Gemini 2.5 Flash'}
                </span>
              </h3>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Domain: {generatedData.domain}
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleCopy}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-vault-850 hover:bg-vault-800 border border-vault-700 text-slate-200 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                onClick={handleDownload}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-vault-850 hover:bg-vault-800 border border-vault-700 text-slate-200 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                <span>Download</span>
              </button>

              <button
                onClick={handleLoadIntoWorkbench}
                className="flex items-center space-x-2 px-4 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-vault-950 transition-all shadow-[0_0_15px_rgba(16,185,129,0.3)]"
              >
                <span>Load Directly into Sanitizer</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Embedded Entity Manifest Bar */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Embedded Synthetic Entity Manifest:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs font-mono">
              <div className="bg-emerald-950/40 border border-emerald-800/60 p-2 rounded-lg">
                <span className="text-slate-400 text-[10px] block">EMAIL</span>
                <span className="text-emerald-400 font-bold">{generatedData.embeddedEntityManifest.EMAIL}</span>
              </div>
              <div className="bg-sky-950/40 border border-sky-800/60 p-2 rounded-lg">
                <span className="text-slate-400 text-[10px] block">PHONE</span>
                <span className="text-sky-400 font-bold">{generatedData.embeddedEntityManifest.PHONE}</span>
              </div>
              <div className="bg-cyan-950/40 border border-cyan-800/60 p-2 rounded-lg">
                <span className="text-slate-400 text-[10px] block">IP_ADDRESS</span>
                <span className="text-cyan-400 font-bold">{generatedData.embeddedEntityManifest.IP_ADDRESS}</span>
              </div>
              <div className="bg-amber-950/40 border border-amber-800/60 p-2 rounded-lg">
                <span className="text-slate-400 text-[10px] block">IN_PAN</span>
                <span className="text-amber-400 font-bold">{generatedData.embeddedEntityManifest.IN_PAN}</span>
              </div>
              <div className="bg-rose-950/40 border border-rose-800/60 p-2 rounded-lg">
                <span className="text-slate-400 text-[10px] block">IN_AADHAAR</span>
                <span className="text-rose-400 font-bold">{generatedData.embeddedEntityManifest.IN_AADHAAR}</span>
              </div>
              <div className="bg-violet-950/40 border border-violet-800/60 p-2 rounded-lg">
                <span className="text-slate-400 text-[10px] block">CREDIT_CARD</span>
                <span className="text-violet-400 font-bold">{generatedData.embeddedEntityManifest.CREDIT_CARD}</span>
              </div>
              <div className="bg-vault-850 border border-vault-700 p-2 rounded-lg">
                <span className="text-slate-400 text-[10px] block">FALSE POSITIVES</span>
                <span className="text-amber-300 font-bold">{generatedData.embeddedEntityManifest.INTENTIONAL_FALSE_POSITIVES}</span>
              </div>
            </div>
          </div>

          {/* Synthetic Content Preview Window */}
          <div className="border border-vault-800 rounded-xl overflow-hidden">
            <div className="bg-vault-950 px-3 py-1.5 text-[11px] text-slate-400 font-mono flex items-center justify-between border-b border-vault-800">
              <span>Preview Window</span>
              <span>{generatedData.syntheticContent.length} bytes</span>
            </div>
            <pre className="p-4 bg-vault-950/60 text-slate-200 font-mono text-xs max-h-96 overflow-auto leading-relaxed whitespace-pre-wrap break-all">
              {generatedData.syntheticContent}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
