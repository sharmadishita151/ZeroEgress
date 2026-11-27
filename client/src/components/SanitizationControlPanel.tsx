import React from 'react';
import {
  PiiCategory,
  RedactionMode,
  SanitizationConfig,
  FullMaskStyle,
} from '@shared/schemas';
import {
  ShieldAlert,
  CreditCard,
  Mail,
  Phone,
  Globe,
  FileCheck2,
  Lock,
  Layers,
  Check,
} from 'lucide-react';

interface SanitizationControlPanelProps {
  config: SanitizationConfig;
  onChange: (updated: SanitizationConfig) => void;
  categoryCounts: Record<PiiCategory, number>;
}

export const CATEGORY_INFO: Record<
  PiiCategory,
  { label: string; icon: React.ElementType; color: string; bg: string; border: string; prefixTag: string }
> = {
  EMAIL: {
    label: 'Email Addresses',
    icon: Mail,
    color: 'text-emerald-400',
    bg: 'bg-emerald-950/50',
    border: 'border-emerald-700/80',
    prefixTag: 'EMAIL',
  },
  CREDIT_CARD: {
    label: 'Credit Cards (Luhn)',
    icon: CreditCard,
    color: 'text-violet-400',
    bg: 'bg-violet-950/50',
    border: 'border-violet-700/80',
    prefixTag: 'CARD',
  },
  IN_AADHAAR: {
    label: 'Indian Aadhaar (Verhoeff)',
    icon: ShieldAlert,
    color: 'text-rose-400',
    bg: 'bg-rose-950/50',
    border: 'border-rose-700/80',
    prefixTag: 'AADHAAR',
  },
  IN_PAN: {
    label: 'Indian PAN Tax ID',
    icon: FileCheck2,
    color: 'text-amber-400',
    bg: 'bg-amber-950/50',
    border: 'border-amber-700/80',
    prefixTag: 'PAN',
  },
  PHONE: {
    label: 'Phone (E.164 / +91)',
    icon: Phone,
    color: 'text-sky-400',
    bg: 'bg-sky-950/50',
    border: 'border-sky-700/80',
    prefixTag: 'PHONE',
  },
  IP_ADDRESS: {
    label: 'IP Addresses (IPv4/v6)',
    icon: Globe,
    color: 'text-cyan-400',
    bg: 'bg-cyan-950/50',
    border: 'border-cyan-700/80',
    prefixTag: 'IP',
  },
};

export const SanitizationControlPanel: React.FC<SanitizationControlPanelProps> = ({
  config,
  onChange,
  categoryCounts,
}) => {
  const setMode = (mode: RedactionMode) => {
    onChange({ ...config, mode });
  };

  const toggleCategory = (cat: PiiCategory) => {
    onChange({
      ...config,
      enabledCategories: {
        ...config.enabledCategories,
        [cat]: !config.enabledCategories[cat],
      },
    });
  };

  const setMaskStyle = (fullMaskStyle: FullMaskStyle) => {
    onChange({ ...config, fullMaskStyle });
  };

  return (
    <section aria-labelledby="controls-section-title" className="bg-vault-900/80 border border-vault-800 rounded-2xl p-4 shadow-lg space-y-4">
      <h2 id="controls-section-title" className="sr-only">Sanitization Configuration Controls</h2>

      {/* 1. Accessible Redaction Mode Selector */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span id="redaction-mode-group-label" className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
            <Lock className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            <span>Redaction Strategy Mode</span>
          </span>
          <span className="text-[11px] text-slate-400 font-mono">
            Deterministic transformation
          </span>
        </div>

        <div
          role="radiogroup"
          aria-labelledby="redaction-mode-group-label"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2"
        >
          {/* Full Mask */}
          <button
            type="button"
            role="radio"
            aria-checked={config.mode === 'FULL_MASK'}
            onClick={() => setMode('FULL_MASK')}
            className={`p-3 rounded-xl border text-left transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
              config.mode === 'FULL_MASK'
                ? 'bg-cyan-950/60 border-cyan-500/80 shadow-[0_0_15px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500'
                : 'bg-vault-850 hover:bg-vault-800 border-vault-700/70 text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-white">Full Mask</span>
              {config.mode === 'FULL_MASK' && <Check className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />}
            </div>
            <p className="text-[11px] text-slate-400 leading-tight">
              Replaces with category tags e.g.{' '}
              <span className="font-mono text-cyan-300">[REDACTED_CARD]</span>
            </p>
          </button>

          {/* Partial Mask */}
          <button
            type="button"
            role="radio"
            aria-checked={config.mode === 'PARTIAL_MASK'}
            onClick={() => setMode('PARTIAL_MASK')}
            className={`p-3 rounded-xl border text-left transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
              config.mode === 'PARTIAL_MASK'
                ? 'bg-cyan-950/60 border-cyan-500/80 shadow-[0_0_15px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500'
                : 'bg-vault-850 hover:bg-vault-800 border-vault-700/70 text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-white">Partial Mask</span>
              {config.mode === 'PARTIAL_MASK' && <Check className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />}
            </div>
            <p className="text-[11px] text-slate-400 leading-tight">
              Retains verifiable context e.g.{' '}
              <span className="font-mono text-cyan-300">XXXX-XXXX-XXXX-0366</span>
            </p>
          </button>

          {/* Consistent Pseudonymization */}
          <button
            type="button"
            role="radio"
            aria-checked={config.mode === 'PSEUDONYMIZE'}
            onClick={() => setMode('PSEUDONYMIZE')}
            className={`p-3 rounded-xl border text-left transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
              config.mode === 'PSEUDONYMIZE'
                ? 'bg-cyan-950/60 border-cyan-500/80 shadow-[0_0_15px_rgba(6,182,212,0.15)] ring-1 ring-cyan-500'
                : 'bg-vault-850 hover:bg-vault-800 border-vault-700/70 text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-white">Consistent Pseudonym</span>
              {config.mode === 'PSEUDONYMIZE' && <Check className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />}
            </div>
            <p className="text-[11px] text-slate-400 leading-tight">
              Session Map guarantees identical tokens e.g.{' '}
              <span className="font-mono text-cyan-300">EMAIL_01</span>
            </p>
          </button>
        </div>
      </div>

      {/* 2. Category Toggles with aria-pressed & Live Entity Counters */}
      <div>
        <span id="category-toggles-label" className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5 mb-2">
          <Layers className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
          <span>PII Category Toggles & Live Counts</span>
        </span>

        <div
          role="group"
          aria-labelledby="category-toggles-label"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
        >
          {(Object.keys(CATEGORY_INFO) as PiiCategory[]).map((cat) => {
            const info = CATEGORY_INFO[cat];
            const Icon = info.icon;
            const isEnabled = config.enabledCategories[cat];
            const count = categoryCounts[cat] || 0;

            return (
              <button
                key={cat}
                type="button"
                aria-pressed={isEnabled}
                aria-label={`${info.label}: ${isEnabled ? 'Enabled' : 'Disabled'}, ${count} detected`}
                onClick={() => toggleCategory(cat)}
                className={`p-2.5 rounded-xl border flex flex-col justify-between transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                  isEnabled
                    ? `${info.bg} ${info.border} shadow-sm`
                    : 'bg-vault-850/50 border-vault-800/80 text-slate-500 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1.5">
                  <Icon className={`w-4 h-4 ${isEnabled ? info.color : 'text-slate-500'}`} aria-hidden="true" />
                  <span
                    className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                      count > 0
                        ? 'bg-vault-950 text-white border border-vault-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </div>
                <div className="text-left w-full">
                  <p className={`text-[11px] font-semibold truncate ${isEnabled ? 'text-slate-200' : 'text-slate-500'}`}>
                    {info.label.split(' ')[0]}
                  </p>
                  <p className="text-[9px] text-slate-400 truncate">
                    {isEnabled ? 'Active' : 'Disabled'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Checksum & Parser Strictness Controls with Accessible Labels */}
      <div className="pt-2 border-t border-vault-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          {/* Strict Luhn */}
          <div className="flex items-center space-x-2">
            <input
              id="strict-luhn-toggle"
              type="checkbox"
              checked={config.strictLuhn}
              onChange={(e) => onChange({ ...config, strictLuhn: e.target.checked })}
              className="rounded bg-vault-950 border-vault-700 text-cyan-500 focus:ring-cyan-500 cursor-pointer"
            />
            <label htmlFor="strict-luhn-toggle" className="text-slate-300 cursor-pointer select-none">
              Strict Luhn Mod-10 Checksum (Credit Cards)
            </label>
          </div>

          {/* Strict Verhoeff */}
          <div className="flex items-center space-x-2">
            <input
              id="strict-verhoeff-toggle"
              type="checkbox"
              checked={config.strictVerhoeff}
              onChange={(e) => onChange({ ...config, strictVerhoeff: e.target.checked })}
              className="rounded bg-vault-950 border-vault-700 text-cyan-500 focus:ring-cyan-500 cursor-pointer"
            />
            <label htmlFor="strict-verhoeff-toggle" className="text-slate-300 cursor-pointer select-none">
              Strict Verhoeff D5 Checksum (Indian Aadhaar)
            </label>
          </div>

          {/* CSV Cell-Boundary Safe Mode */}
          <div className="flex items-center space-x-2">
            <input
              id="csv-safe-toggle"
              type="checkbox"
              checked={config.preserveCsvStructure}
              onChange={(e) => onChange({ ...config, preserveCsvStructure: e.target.checked })}
              className="rounded bg-vault-950 border-vault-700 text-cyan-500 focus:ring-cyan-500 cursor-pointer"
            />
            <label htmlFor="csv-safe-toggle" className="text-slate-300 cursor-pointer select-none">
              RFC-4180 CSV Safe Mode
            </label>
          </div>
        </div>

        {/* Full Mask Tag Style */}
        {config.mode === 'FULL_MASK' && (
          <div className="flex items-center space-x-2">
            <label htmlFor="mask-tag-style-select" className="text-slate-400">
              Tag Style:
            </label>
            <select
              id="mask-tag-style-select"
              value={config.fullMaskStyle}
              onChange={(e) => setMaskStyle(e.target.value as FullMaskStyle)}
              className="bg-vault-950 border border-vault-700 rounded-lg px-2 py-1 text-slate-200 font-mono text-xs focus:ring-cyan-500 focus:border-cyan-500"
            >
              <option value="CATEGORY_TAG">[REDACTED_CATEGORY]</option>
              <option value="UNIFORM_BLOCK">[REDACTED]</option>
            </select>
          </div>
        )}
      </div>
    </section>
  );
};
