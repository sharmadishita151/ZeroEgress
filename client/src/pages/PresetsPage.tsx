import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CreatePresetInput,
  SanitizationPresetRecord,
  DocumentDomain,
  RedactionMode,
  FullMaskStyle,
} from '@shared/schemas';
import { api } from '../lib/api';
import {
  Sliders,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  BookmarkCheck,
} from 'lucide-react';

const SYSTEM_RECOMMENDED_PRESETS: CreatePresetInput[] = [
  {
    name: 'HIPAA Clinical Strict',
    domain: 'CLINICAL_NOTES',
    redaction_mode: 'FULL_MASK',
    enabled_categories: {
      EMAIL: true,
      PHONE: true,
      IP_ADDRESS: true,
      IN_PAN: true,
      IN_AADHAAR: true,
      CREDIT_CARD: true,
    },
    strict_luhn: true,
    strict_verhoeff: true,
    preserve_csv_structure: true,
    full_mask_style: 'CATEGORY_TAG',
  },
  {
    name: 'India DPDP Act KYC Mask',
    domain: 'SUPPORT_TICKETS',
    redaction_mode: 'PARTIAL_MASK',
    enabled_categories: {
      EMAIL: true,
      PHONE: true,
      IP_ADDRESS: false,
      IN_PAN: true,
      IN_AADHAAR: true,
      CREDIT_CARD: true,
    },
    strict_luhn: true,
    strict_verhoeff: true,
    preserve_csv_structure: true,
    full_mask_style: 'CATEGORY_TAG',
  },
  {
    name: 'Support Log Pseudonymizer',
    domain: 'APPLICATION_LOGS',
    redaction_mode: 'PSEUDONYMIZE',
    enabled_categories: {
      EMAIL: true,
      PHONE: true,
      IP_ADDRESS: true,
      IN_PAN: false,
      IN_AADHAAR: false,
      CREDIT_CARD: true,
    },
    strict_luhn: true,
    strict_verhoeff: true,
    preserve_csv_structure: true,
    full_mask_style: 'CATEGORY_TAG',
  },
];

export const PresetsPage: React.FC = () => {
  const navigate = useNavigate();
  const [presets, setPresets] = useState<SanitizationPresetRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New preset form state
  const [newName, setNewName] = useState('');
  const [newDomain, setNewDomain] = useState<DocumentDomain>('APPLICATION_LOGS');
  const [newMode, setNewMode] = useState<RedactionMode>('FULL_MASK');
  const [newStrictLuhn, setNewStrictLuhn] = useState(true);
  const [newStrictVerhoeff, setNewStrictVerhoeff] = useState(true);
  const [newPreserveCsv, setNewPreserveCsv] = useState(true);
  const [newMaskStyle, setNewMaskStyle] = useState<FullMaskStyle>('CATEGORY_TAG');

  useEffect(() => {
    loadPresets();
  }, []);

  const loadPresets = async () => {
    setIsLoading(true);
    try {
      const data = await api.getPresets();
      setPresets(data);
    } catch {
      // fallback
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyPreset = (preset: CreatePresetInput) => {
    // Save to session storage so Workbench can load it
    sessionStorage.setItem('zeroegress_active_preset', JSON.stringify(preset));
    navigate('/');
  };

  const handleCreatePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const payload: CreatePresetInput = {
      name: newName.trim(),
      domain: newDomain,
      redaction_mode: newMode,
      enabled_categories: {
        EMAIL: true,
        PHONE: true,
        IP_ADDRESS: true,
        IN_PAN: true,
        IN_AADHAAR: true,
        CREDIT_CARD: true,
      },
      strict_luhn: newStrictLuhn,
      strict_verhoeff: newStrictVerhoeff,
      preserve_csv_structure: newPreserveCsv,
      full_mask_style: newMaskStyle,
    };

    try {
      await api.createPreset(payload);
      setShowCreateModal(false);
      setNewName('');
      loadPresets();
    } catch (err: any) {
      alert(`Failed to save preset: ${err.message || 'Error'}`);
    }
  };

  const handleDeletePreset = async (id: string) => {
    await api.deletePreset(id);
    loadPresets();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-vault-800 pb-5">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">
              Policy <span className="text-cyan-400">Presets & Profiles</span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Reusable redaction policies and compliance profiles synced via Supabase / Local storage.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-vault-950 transition-all shadow-[0_0_15px_rgba(6,182,212,0.25)]"
        >
          <Plus className="w-4 h-4" />
          <span>New Policy Profile</span>
        </button>
      </div>

      {/* System Recommended Presets */}
      <div>
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center space-x-1.5">
          <BookmarkCheck className="w-4 h-4 text-cyan-400" />
          <span>Standard Regulatory Policy Presets</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SYSTEM_RECOMMENDED_PRESETS.map((p, idx) => (
            <div
              key={idx}
              className="bg-vault-900/80 border border-vault-800 rounded-2xl p-4 shadow-md flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-bold text-white">{p.name}</h4>
                  <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-cyan-950 text-cyan-300 border border-cyan-800/60">
                    {p.redaction_mode}
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-mono">Domain: {p.domain}</p>
                <div className="mt-2 text-[11px] text-slate-300 space-y-1">
                  <div className="flex items-center space-x-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>Luhn Mod-10 Checksum: Active</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>Verhoeff D5 Checksum: Active</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleApplyPreset(p)}
                className="w-full flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-vault-850 hover:bg-vault-800 border border-vault-700 text-cyan-300 transition-colors"
              >
                <span>Apply to Workbench</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* User Custom Presets */}
      <div>
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center space-x-1.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Your Custom Policies</span>
        </h3>

        {isLoading ? (
          <div className="text-center py-6 text-slate-500 text-xs">Loading presets...</div>
        ) : presets.length === 0 ? (
          <div className="bg-vault-900/50 border border-vault-800 rounded-xl p-8 text-center text-slate-400 text-xs">
            No custom presets created yet. Click "New Policy Profile" above to create one.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {presets.map((p) => (
              <div
                key={p.id}
                className="bg-vault-900/80 border border-vault-800 rounded-2xl p-4 shadow-md flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-sm font-bold text-white">{p.name}</h4>
                    <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-cyan-950 text-cyan-300 border border-cyan-800/60">
                      {p.redaction_mode}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono">Domain: {p.domain}</p>
                </div>

                <div className="flex items-center space-x-2 pt-2 border-t border-vault-800">
                  <button
                    onClick={() => handleApplyPreset(p)}
                    className="flex-1 flex items-center justify-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-vault-850 hover:bg-vault-800 border border-vault-700 text-slate-200 transition-colors"
                  >
                    <span>Apply</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeletePreset(p.id)}
                    title="Delete Preset"
                    className="p-1.5 rounded-lg hover:bg-vault-800 text-slate-400 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Preset Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-preset-title"
            className="bg-vault-900 border border-vault-700 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4"
          >
            <h3 id="create-preset-title" className="text-base font-bold text-white">Create Policy Preset</h3>

            <form onSubmit={handleCreatePreset} className="space-y-3 text-xs">
              <div>
                <label htmlFor="new-preset-name" className="text-slate-300 font-semibold block mb-1">
                  Policy Name
                </label>
                <input
                  id="new-preset-name"
                  type="text"
                  required
                  placeholder="e.g. EU External Vendor Scrub"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-vault-950 border border-vault-700 rounded-lg px-3 py-2 text-slate-200 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="new-preset-domain" className="text-slate-300 font-semibold block mb-1">
                  Document Domain
                </label>
                <select
                  id="new-preset-domain"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value as DocumentDomain)}
                  className="w-full bg-vault-950 border border-vault-700 rounded-lg px-3 py-2 text-slate-200 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <option value="APPLICATION_LOGS">Application Error Logs</option>
                  <option value="SUPPORT_TICKETS">Customer Support Tickets</option>
                  <option value="HR_RESUMES">HR Candidate Resumes</option>
                  <option value="CLINICAL_NOTES">Clinical & Medical Notes</option>
                  <option value="TABULAR_CSV">Tabular CSV Export</option>
                </select>
              </div>

              <div>
                <label htmlFor="new-preset-mode" className="text-slate-300 font-semibold block mb-1">
                  Redaction Mode
                </label>
                <select
                  id="new-preset-mode"
                  value={newMode}
                  onChange={(e) => setNewMode(e.target.value as RedactionMode)}
                  className="w-full bg-vault-950 border border-vault-700 rounded-lg px-3 py-2 text-slate-200 focus:ring-cyan-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <option value="FULL_MASK">Full Mask</option>
                  <option value="PARTIAL_MASK">Partial Mask</option>
                  <option value="PSEUDONYMIZE">Consistent Pseudonymization</option>
                </select>
              </div>

              {newMode === 'FULL_MASK' && (
                <div>
                  <label htmlFor="new-preset-mask-style" className="text-slate-300 font-semibold block mb-1">
                    Full Mask Style
                  </label>
                  <select
                    id="new-preset-mask-style"
                    value={newMaskStyle}
                    onChange={(e) => setNewMaskStyle(e.target.value as FullMaskStyle)}
                    className="w-full bg-vault-950 border border-vault-700 rounded-lg px-3 py-2 text-slate-200 focus:ring-cyan-500 focus:border-cyan-500 font-mono focus:outline-none focus:ring-2 focus:ring-cyan-400"
                  >
                    <option value="CATEGORY_TAG">[REDACTED_CATEGORY]</option>
                    <option value="UNIFORM_BLOCK">[REDACTED]</option>
                  </select>
                </div>
              )}

              <div className="space-y-2 pt-2 border-t border-vault-800">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    id="new-preset-strict-luhn"
                    type="checkbox"
                    checked={newStrictLuhn}
                    onChange={(e) => setNewStrictLuhn(e.target.checked)}
                    className="rounded bg-vault-950 border-vault-700 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span className="text-slate-300">Strict Luhn Mod-10 Validation</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    id="new-preset-strict-verhoeff"
                    type="checkbox"
                    checked={newStrictVerhoeff}
                    onChange={(e) => setNewStrictVerhoeff(e.target.checked)}
                    className="rounded bg-vault-950 border-vault-700 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span className="text-slate-300">Strict Verhoeff Aadhaar Checksum</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    id="new-preset-preserve-csv"
                    type="checkbox"
                    checked={newPreserveCsv}
                    onChange={(e) => setNewPreserveCsv(e.target.checked)}
                    className="rounded bg-vault-950 border-vault-700 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span className="text-slate-300">RFC-4180 CSV Safe Mode</span>
                </label>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-4 border-t border-vault-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3 py-1.5 rounded-lg text-slate-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-slate-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl font-bold bg-cyan-500 hover:bg-cyan-400 text-vault-950 focus:outline-none focus:ring-2 focus:ring-cyan-300 shadow-md"
                >
                  Save Preset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
