import React, { useState } from 'react';
import { PseudonymMappingEntry } from '../engine/redactors';
import { CATEGORY_INFO } from './SanitizationControlPanel';
import { Fingerprint, Trash2, Eye, EyeOff, Download } from 'lucide-react';

interface PseudonymRegistryDrawerProps {
  registry: PseudonymMappingEntry[];
  onWipeSession: () => void;
}

export const PseudonymRegistryDrawer: React.FC<PseudonymRegistryDrawerProps> = ({
  registry,
  onWipeSession,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showRawValues, setShowRawValues] = useState(false);

  if (registry.length === 0) return null;

  const exportRegistryJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(registry, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'zeroegress_session_pseudonym_map.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <section aria-labelledby="pseudonym-registry-heading" className="bg-vault-900/80 border border-cyan-800/40 rounded-2xl p-4 shadow-lg">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Fingerprint className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 id="pseudonym-registry-heading" className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
              <span>Ephemeral Pseudonym Registry</span>
              <span className="px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60 font-mono text-[10px]">
                {registry.length} mappings
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              In-memory mapping table guarantees referential consistency. Never saved to disk/server.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls="pseudonym-table-container"
            onClick={() => setIsOpen(!isOpen)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-vault-850 hover:bg-vault-800 border border-vault-700 text-slate-300 hover:text-cyan-300 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            {isOpen ? 'Hide Mapping Table' : 'Inspect Mappings'}
          </button>

          <button
            type="button"
            onClick={onWipeSession}
            aria-label="Wipe ephemeral session pseudonym memory"
            title="Wipe Session Memory"
            className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 transition-colors focus:outline-none focus:ring-2 focus:ring-rose-400"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
            <span>Wipe Memory</span>
          </button>
        </div>
      </div>

      {isOpen && (
        <div id="pseudonym-table-container" className="mt-4 pt-3 border-t border-vault-800 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setShowRawValues(!showRawValues)}
                aria-pressed={showRawValues}
                className="flex items-center space-x-1 text-slate-400 hover:text-cyan-300 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded px-1.5 py-0.5"
              >
                {showRawValues ? <EyeOff className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" /> : <Eye className="w-3.5 h-3.5" aria-hidden="true" />}
                <span>{showRawValues ? 'Obscure Raw Values' : 'Reveal Raw Values'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={exportRegistryJson}
              aria-label="Export ephemeral mapping key as JSON file"
              className="flex items-center space-x-1 text-cyan-400 hover:text-cyan-300 transition-colors font-medium focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded px-1.5 py-0.5"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Key (.json)</span>
            </button>
          </div>

          <div className="max-h-60 overflow-auto border border-vault-800 rounded-xl">
            <table className="w-full text-left font-mono text-xs">
              <caption className="sr-only">Session Pseudonym Mapping Registry</caption>
              <thead className="bg-vault-950 text-slate-400 uppercase text-[10px] tracking-wider sticky top-0">
                <tr>
                  <th scope="col" className="px-3 py-2">Category</th>
                  <th scope="col" className="px-3 py-2">Raw Value (In-Memory)</th>
                  <th scope="col" className="px-3 py-2">Consistent Pseudonym</th>
                  <th scope="col" className="px-3 py-2 text-right">Occurrences</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-vault-800/80 bg-vault-900/60">
                {registry.map((entry, idx) => {
                  const info = CATEGORY_INFO[entry.category];
                  return (
                    <tr key={idx} className="hover:bg-vault-850/50">
                      <td className="px-3 py-2">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${info.bg} ${info.color} border ${info.border}`}
                        >
                          {entry.category}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-slate-300">
                        {showRawValues ? entry.rawValue : '••••••••••••••••'}
                      </td>
                      <td className="px-3 py-2 font-bold text-cyan-300">
                        {entry.token}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-400">
                        {entry.occurrenceCount}x
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
