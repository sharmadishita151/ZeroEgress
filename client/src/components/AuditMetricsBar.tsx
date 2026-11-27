import React from 'react';
import { PiiCategory } from '@shared/schemas';
import { ShieldCheck, FilterX, Clock, Database } from 'lucide-react';

interface AuditMetricsBarProps {
  totalEntities: number;
  categoryCounts?: Record<PiiCategory, number>;
  falsePositivesCount: number;
  processingTimeMs: number;
  characterCount: number;
}

export const AuditMetricsBar: React.FC<AuditMetricsBarProps> = ({
  totalEntities,
  falsePositivesCount,
  processingTimeMs,
  characterCount,
}) => {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-labelledby="metrics-bar-heading"
      className="grid grid-cols-2 sm:grid-cols-4 gap-3"
    >
      <h2 id="metrics-bar-heading" className="sr-only">Live Sanitization Metrics and Performance KPIs</h2>

      {/* 1. Total Entities Masked */}
      <div className="bg-vault-900/80 border border-vault-800 rounded-xl p-3 shadow-md flex items-center space-x-3">
        <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
          <ShieldCheck className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Entities Sanitized
          </p>
          <p className="text-xl font-bold font-mono text-emerald-400" aria-label={`${totalEntities} entities sanitized`}>
            {totalEntities.toLocaleString()}
          </p>
        </div>
      </div>

      {/* 2. False Positives Filtered */}
      <div className="bg-vault-900/80 border border-vault-800 rounded-xl p-3 shadow-md flex items-center space-x-3">
        <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 flex-shrink-0">
          <FilterX className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            False Positives Filtered
          </p>
          <p className="text-xl font-bold font-mono text-amber-400" aria-label={`${falsePositivesCount} false positives filtered`}>
            {falsePositivesCount.toLocaleString()}
          </p>
        </div>
      </div>

      {/* 3. Client Latency */}
      <div className="bg-vault-900/80 border border-vault-800 rounded-xl p-3 shadow-md flex items-center space-x-3">
        <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 flex-shrink-0">
          <Clock className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Processing Latency
          </p>
          <p className="text-xl font-bold font-mono text-cyan-300" aria-label={`Processing latency ${processingTimeMs} milliseconds`}>
            {processingTimeMs} <span className="text-xs text-slate-400 font-sans">ms</span>
          </p>
        </div>
      </div>

      {/* 4. Document Volume */}
      <div className="bg-vault-900/80 border border-vault-800 rounded-xl p-3 shadow-md flex items-center space-x-3">
        <div className="w-9 h-9 rounded-lg bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-violet-400 flex-shrink-0">
          <Database className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
            Document Size
          </p>
          <p className="text-xl font-bold font-mono text-violet-300" aria-label={`Document size ${characterCount} bytes`}>
            {characterCount < 1024
              ? `${characterCount} B`
              : `${(characterCount / 1024).toFixed(1)} KB`}
          </p>
        </div>
      </div>
    </section>
  );
};
