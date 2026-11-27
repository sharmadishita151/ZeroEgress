import React from 'react';
import { SAMPLE_PRESETS, SamplePreset } from '../engine/samples';
import { Sparkles, Trash2, FileText, Table, Bug, HelpCircle, UserCheck, Stethoscope } from 'lucide-react';

interface SamplePresetBarProps {
  onSelectSample: (sample: SamplePreset) => void;
  onClear: () => void;
  hasContent: boolean;
  isCompact?: boolean;
  className?: string;
}

const ICONS: Record<string, React.ElementType> = {
  'app-logs': Bug,
  'kyc-ticket': HelpCircle,
  'hr-resume': UserCheck,
  'clinical-note': Stethoscope,
  'csv-crm': Table,
};

export const SamplePresetBar: React.FC<SamplePresetBarProps> = ({
  onSelectSample,
  onClear,
  hasContent,
  isCompact = false,
  className = '',
}) => {
  return (
    <section
      aria-labelledby="sample-presets-heading"
      className={
        isCompact
          ? `flex flex-wrap items-center justify-between gap-2 ${className}`
          : `bg-vault-900/60 border border-vault-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5 ${className}`
      }
    >
      <h2 id="sample-presets-heading" className="sr-only">1-Click Test Sample Presets</h2>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider mr-1">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
          <span>1-Click Test Presets:</span>
        </div>

        {SAMPLE_PRESETS.map((preset) => {
          const Icon = ICONS[preset.id] || FileText;
          return (
            <button
              key={preset.id}
              onClick={() => onSelectSample(preset)}
              aria-label={`Load sample preset: ${preset.name} (${preset.format} format)`}
              title={preset.description}
              className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-vault-850 hover:bg-vault-800 border border-vault-700/80 text-slate-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              <Icon className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              <span>{preset.name}</span>
              <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-vault-950 text-slate-400" aria-hidden="true">
                {preset.format}
              </span>
            </button>
          );
        })}
      </div>

      {hasContent && (
        <button
          onClick={onClear}
          aria-label="Clear document text editor"
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-950/30 hover:bg-rose-900/40 text-rose-300 border border-rose-800/40 hover:border-rose-700 transition-colors ml-auto focus:outline-none focus:ring-2 focus:ring-rose-400"
        >
          <Trash2 className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
          <span>Clear Editor</span>
        </button>
      )}
    </section>
  );
};
