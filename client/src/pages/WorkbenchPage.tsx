import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  DocumentDomain,
  SanitizationConfig,
} from '@shared/schemas';
import { SamplePreset, SAMPLE_PRESETS } from '../engine/samples';
import { detectPii, DetectionResult } from '../engine/detectors';
import { applyRedaction, PseudonymMappingEntry } from '../engine/redactors';
import { sanitizeCsv } from '../engine/csvSanitizer';
import { SamplePresetBar } from '../components/SamplePresetBar';
import { FileDropzone } from '../components/FileDropzone';
import { SanitizationControlPanel } from '../components/SanitizationControlPanel';
import { DiffWorkbench } from '../components/DiffWorkbench';
import { AuditMetricsBar } from '../components/AuditMetricsBar';
import { PseudonymRegistryDrawer } from '../components/PseudonymRegistryDrawer';
import { ExportActionBar } from '../components/ExportActionBar';
import { HelixChronoMatrix } from '@/components/ui/helix-chrono-matrix';
import {
  Sparkles,
  UploadCloud,
  FileCheck2,
  X,
  Trash2,
  Eye,
  EyeOff,
} from 'lucide-react';

const DEFAULT_CONFIG: SanitizationConfig = {
  mode: 'FULL_MASK',
  enabledCategories: {
    EMAIL: true,
    PHONE: true,
    IP_ADDRESS: true,
    IN_PAN: true,
    IN_AADHAAR: true,
    CREDIT_CARD: true,
  },
  strictLuhn: true,
  strictVerhoeff: true,
  preserveCsvStructure: true,
  fullMaskStyle: 'CATEGORY_TAG',
  customPrefixMap: {
    EMAIL: 'EMAIL',
    PHONE: 'PHONE',
    IP_ADDRESS: 'IP',
    IN_PAN: 'PAN',
    IN_AADHAAR: 'AADHAAR',
    CREDIT_CARD: 'CARD',
  },
};

export const WorkbenchPage: React.FC = () => {
  // Document state
  const [inputText, setInputText] = useState<string>(SAMPLE_PRESETS[0].content);
  const [activeFile, setActiveFile] = useState<{
    name: string;
    size: number;
    format: 'TEXT' | 'CSV';
  } | null>(null);
  const [domain, setDomain] = useState<DocumentDomain>('APPLICATION_LOGS');

  // Ingestion tab: clean switcher between 1-Click Samples and File Upload
  const [activeIngestionTab, setActiveIngestionTab] = useState<'SAMPLES' | 'UPLOAD'>('SAMPLES');

  // Interactive Helix Chrono Matrix Hero banner visibility
  const [showMatrixHero, setShowMatrixHero] = useState<boolean>(true);

  // Sanitization Config
  const [config, setConfig] = useState<SanitizationConfig>(DEFAULT_CONFIG);

  // Pseudonym registry wipe trigger
  const [registryWipeCounter, setRegistryWipeCounter] = useState(0);

  // Check for synthetic loads or applied presets from session storage on mount
  useEffect(() => {
    const pendingSynthetic = sessionStorage.getItem('zeroegress_synthetic_load');
    if (pendingSynthetic) {
      try {
        const parsed = JSON.parse(pendingSynthetic);
        setInputText(parsed.content || '');
        setDomain(parsed.domain || 'APPLICATION_LOGS');
        setActiveFile({
          name: parsed.name || 'synthetic_dataset.txt',
          size: new Blob([parsed.content || '']).size,
          format: parsed.format || 'TEXT',
        });
        sessionStorage.removeItem('zeroegress_synthetic_load');
      } catch {
        // ignore
      }
    }

    const pendingPreset = sessionStorage.getItem('zeroegress_active_preset');
    if (pendingPreset) {
      try {
        const parsed = JSON.parse(pendingPreset);
        setConfig((prev: SanitizationConfig) => ({
          ...prev,
          mode: parsed.redaction_mode || prev.mode,
          enabledCategories: parsed.enabled_categories || prev.enabledCategories,
          strictLuhn: parsed.strict_luhn ?? prev.strictLuhn,
          strictVerhoeff: parsed.strict_verhoeff ?? prev.strictVerhoeff,
          preserveCsvStructure: parsed.preserve_csv_structure ?? prev.preserveCsvStructure,
          fullMaskStyle: parsed.full_mask_style || prev.fullMaskStyle,
        }));
        if (parsed.domain) {
          setDomain(parsed.domain);
        }
        sessionStorage.removeItem('zeroegress_active_preset');
      } catch {
        // ignore
      }
    }
  }, []);

  const isCsv = Boolean(
    (activeFile && activeFile.format === 'CSV') ||
      (domain === 'TABULAR_CSV' && inputText.includes(','))
  );

  // Reactive Detection & Redaction Transformation
  const {
    sanitizedText,
    detectionResult,
    pseudonymRegistry,
    processingTimeMs,
  } = useMemo(() => {
    const startTime = performance.now();

    if (!inputText || inputText.trim().length === 0) {
      return {
        sanitizedText: '',
        detectionResult: {
          matches: [],
          falsePositivesCount: 0,
          falsePositiveDetails: [],
          categoryCounts: {
            EMAIL: 0,
            PHONE: 0,
            IP_ADDRESS: 0,
            IN_PAN: 0,
            IN_AADHAAR: 0,
            CREDIT_CARD: 0,
          },
          totalEntities: 0,
          processingTimeMs: 0,
        } as DetectionResult,
        pseudonymRegistry: [] as PseudonymMappingEntry[],
        processingTimeMs: 0,
      };
    }

    // CSV Mode
    if (isCsv && config.preserveCsvStructure) {
      const csvResult = sanitizeCsv(inputText, config);
      return {
        sanitizedText: csvResult.sanitizedCsv,
        detectionResult: {
          matches: csvResult.allMatches,
          falsePositivesCount: 0,
          falsePositiveDetails: [],
          categoryCounts: {
            EMAIL: csvResult.allMatches.filter((m) => m.category === 'EMAIL').length,
            PHONE: csvResult.allMatches.filter((m) => m.category === 'PHONE').length,
            IP_ADDRESS: csvResult.allMatches.filter((m) => m.category === 'IP_ADDRESS').length,
            IN_PAN: csvResult.allMatches.filter((m) => m.category === 'IN_PAN').length,
            IN_AADHAAR: csvResult.allMatches.filter((m) => m.category === 'IN_AADHAAR').length,
            CREDIT_CARD: csvResult.allMatches.filter((m) => m.category === 'CREDIT_CARD').length,
          },
          totalEntities: csvResult.totalEntitiesRedacted,
          processingTimeMs: csvResult.processingTimeMs,
        },
        pseudonymRegistry: csvResult.pseudonymRegistry,
        processingTimeMs: csvResult.processingTimeMs,
      };
    }

    // Standard Free-Text Mode
    const detection = detectPii(inputText, config);
    const redaction = applyRedaction(inputText, detection.matches, config);

    const totalTime = Math.round((performance.now() - startTime) * 100) / 100;

    return {
      sanitizedText: redaction.sanitizedText,
      detectionResult: detection,
      pseudonymRegistry: redaction.sessionPseudonymRegistry,
      processingTimeMs: totalTime,
    };
  }, [inputText, config, isCsv, registryWipeCounter]);

  // Handle Preset Load
  const handleSelectSample = useCallback((sample: SamplePreset) => {
    setInputText(sample.content);
    setDomain(sample.domain);
    setActiveFile({
      name: `${sample.id}.${sample.format.toLowerCase()}`,
      size: new Blob([sample.content]).size,
      format: sample.format,
    });
  }, []);

  // Handle File Load
  const handleFileLoaded = useCallback((content: string, fileName: string, format: 'TEXT' | 'CSV') => {
    setInputText(content);
    setActiveFile({
      name: fileName,
      size: new Blob([content]).size,
      format,
    });
    if (format === 'CSV') {
      setDomain('TABULAR_CSV');
    }
  }, []);

  const handleClear = useCallback(() => {
    setInputText('');
    setActiveFile(null);
  }, []);

  const handleWipePseudonyms = useCallback(() => {
    setRegistryWipeCounter((prev) => prev + 1);
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* 0. Home Page Interactive Helix Chrono Matrix Deck */}
      {showMatrixHero && (
        <section
          aria-label="Interactive Helix Chrono Matrix Canvas"
          className="relative w-full rounded-3xl overflow-hidden border border-vault-800/90 shadow-2xl bg-[#090a0f] transition-all duration-300"
        >
          <div className="h-64 sm:h-72 md:h-80 w-full relative">
            <HelixChronoMatrix headline="ZEROEGRESS" className="h-full w-full" />
          </div>
        </section>
      )}

      {/* Page Title & Subtitle Banner */}
      <section aria-labelledby="workbench-hero-title" className="border-b border-vault-800/80 pb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-3">
              <h1 id="workbench-hero-title" className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
                <span className="bg-gradient-to-r from-white via-cyan-200 to-cyan-400 bg-clip-text text-transparent">
                  ZeroEgress
                </span>
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-700/60 text-cyan-300 text-xs font-mono font-semibold shadow-[0_0_12px_rgba(6,182,212,0.15)]">
                Zero-Server Isolation
              </span>
            </div>
            <p className="text-sm font-semibold text-cyan-400 mt-1">
              Client-Side PII Sanitization &amp; Deterministic Redaction Workbench.
            </p>
            <p className="text-xs text-slate-400 mt-0.5 max-w-2xl leading-relaxed">
              Deterministic redaction executed 100% in-browser memory. Zero raw bytes leave your device. Checksum-verified via Luhn Mod-10, Verhoeff D5, PAN holder grammar, and IPv4 bounds.
            </p>
          </div>

          {/* Controls: Target Domain Selector + Hero Visualizer Toggle */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowMatrixHero((prev) => !prev)}
              aria-pressed={showMatrixHero}
              aria-label="Toggle interactive chrono matrix canvas"
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-vault-900 hover:bg-vault-850 text-slate-300 hover:text-white border border-vault-700 transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              {showMatrixHero ? <EyeOff className="w-3.5 h-3.5 text-cyan-400" /> : <Eye className="w-3.5 h-3.5 text-cyan-400" />}
              <span>Matrix Canvas: {showMatrixHero ? 'VISIBLE' : 'HIDDEN'}</span>
            </button>

            <div className="flex items-center space-x-2 bg-vault-900 border border-vault-700 rounded-xl px-3 py-1">
              <label htmlFor="target-document-domain" className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Domain:
              </label>
              <select
                id="target-document-domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value as DocumentDomain)}
                className="bg-transparent text-xs font-semibold text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="APPLICATION_LOGS" className="bg-vault-900">Application Error Logs</option>
                <option value="SUPPORT_TICKETS" className="bg-vault-900">Customer Support Tickets</option>
                <option value="HR_RESUMES" className="bg-vault-900">HR Candidate Resumes</option>
                <option value="CLINICAL_NOTES" className="bg-vault-900">Clinical &amp; Medical Notes</option>
                <option value="TABULAR_CSV" className="bg-vault-900">Tabular CSV Export</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* 1. Decluttered Ingestion Hub (Tabbed: Quick Presets vs File Dropzone) */}
      <section aria-labelledby="ingestion-hub-heading" className="bg-vault-900/60 border border-vault-800 rounded-2xl p-3 shadow-md space-y-2.5">
        <h2 id="ingestion-hub-heading" className="sr-only">Document Ingestion &amp; Input Source</h2>
        
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-vault-800/60 pb-2">
          {/* Source Selector Segment */}
          <div className="flex items-center space-x-1 bg-vault-950 p-1 rounded-xl border border-vault-800">
            <button
              type="button"
              onClick={() => setActiveIngestionTab('SAMPLES')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                activeIngestionTab === 'SAMPLES'
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              <span>1-Click Sample Datasets</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveIngestionTab('UPLOAD')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
                activeIngestionTab === 'UPLOAD'
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              <span>Upload Document (.txt, .csv)</span>
            </button>
          </div>

          {/* Active File Chip & Actions */}
          <div className="flex items-center space-x-2">
            {activeFile && (
              <div className="flex items-center space-x-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-cyan-950/60 border border-cyan-800/60 text-cyan-300">
                <FileCheck2 className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                <span className="font-semibold">{activeFile.name}</span>
                <span className="text-slate-400 font-sans">({(activeFile.size / 1024).toFixed(1)} KB)</span>
                <button
                  type="button"
                  onClick={() => setActiveFile(null)}
                  aria-label="Remove active file"
                  className="text-slate-400 hover:text-rose-400 ml-1 p-0.5 rounded"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {Boolean(inputText) && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear document text editor"
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium text-rose-300 hover:bg-rose-950/40 border border-rose-800/40 transition-colors"
              >
                <Trash2 className="w-3 h-3 text-rose-400" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab Content */}
        {activeIngestionTab === 'SAMPLES' ? (
          <SamplePresetBar
            onSelectSample={handleSelectSample}
            onClear={handleClear}
            hasContent={Boolean(inputText)}
            isCompact={true}
          />
        ) : (
          <FileDropzone
            onFileLoaded={handleFileLoaded}
            activeFile={activeFile}
            onClearFile={() => setActiveFile(null)}
          />
        )}
      </section>

      {/* 2. Sanitization Policy & Mode Controls */}
      <SanitizationControlPanel
        config={config}
        onChange={setConfig}
        categoryCounts={detectionResult.categoryCounts}
      />

      {/* 3. Live Audit Metrics Bar (HUD) */}
      <AuditMetricsBar
        totalEntities={detectionResult.totalEntities}
        categoryCounts={detectionResult.categoryCounts}
        falsePositivesCount={detectionResult.falsePositivesCount}
        processingTimeMs={processingTimeMs}
        characterCount={inputText.length}
      />

      {/* 4. Synchronized Side-by-Side Diff Workbench */}
      <DiffWorkbench
        originalText={inputText}
        onOriginalTextChange={setInputText}
        sanitizedText={sanitizedText}
        matches={detectionResult.matches}
        isCsv={isCsv}
        isProcessing={false}
        processingTimeMs={processingTimeMs}
      />

      {/* 5. Ephemeral In-Memory Pseudonym Registry (Visible during Pseudonymize mode) */}
      {config.mode === 'PSEUDONYMIZE' && (
        <PseudonymRegistryDrawer
          registry={pseudonymRegistry}
          onWipeSession={handleWipePseudonyms}
        />
      )}

      {/* 6. Export & Action Bar */}
      <ExportActionBar
        sanitizedContent={sanitizedText}
        originalFileName={activeFile?.name}
        isCsv={isCsv}
        totalEntities={detectionResult.totalEntities}
        falsePositivesCount={detectionResult.falsePositivesCount}
        categoryCounts={detectionResult.categoryCounts}
        processingTimeMs={processingTimeMs}
        redactionMode={config.mode}
        domain={domain}
      />
    </div>
  );
};
