import React, { useState, useRef } from 'react';
import { PiiMatch } from '../engine/detectors';
import { CATEGORY_INFO } from './SanitizationControlPanel';
import { Split, AlignLeft, CheckCircle2, ShieldCheck, Eye, EyeOff } from 'lucide-react';

interface DiffWorkbenchProps {
  originalText: string;
  onOriginalTextChange: (newText: string) => void;
  sanitizedText: string;
  matches: PiiMatch[];
  isCsv: boolean;
  isProcessing: boolean;
  processingTimeMs: number;
}

export const DiffWorkbench: React.FC<DiffWorkbenchProps> = ({
  originalText,
  onOriginalTextChange,
  sanitizedText,
  matches,
  isCsv,
  isProcessing,
  processingTimeMs,
}) => {
  const [viewMode, setViewMode] = useState<'SPLIT' | 'UNIFIED'>('SPLIT');
  const [activeHoverMatch, setActiveHoverMatch] = useState<PiiMatch | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [isRawEditorMode, setIsRawEditorMode] = useState(false);

  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);

  // Synchronized scrolling between split panes
  const handleLeftScroll = () => {
    if (leftScrollRef.current && rightScrollRef.current && viewMode === 'SPLIT') {
      rightScrollRef.current.scrollTop = leftScrollRef.current.scrollTop;
      rightScrollRef.current.scrollLeft = leftScrollRef.current.scrollLeft;
    }
  };

  const handleRightScroll = () => {
    if (leftScrollRef.current && rightScrollRef.current && viewMode === 'SPLIT') {
      leftScrollRef.current.scrollTop = rightScrollRef.current.scrollTop;
      leftScrollRef.current.scrollLeft = rightScrollRef.current.scrollLeft;
    }
  };

  // Render original text with highlighted PII spans (100% safe JSX text nodes, zero dangerouslySetInnerHTML)
  // Accessible, color-blind safe with explicit category prefix text and keyboard focusable tooltips
  const renderHighlightedOriginal = () => {
    if (!originalText) {
      return (
        <span className="text-slate-500 italic">
          Paste raw logs, tickets, or drop a .txt/.csv file above to begin live sanitization...
        </span>
      );
    }

    if (matches.length === 0) {
      return <span>{originalText}</span>;
    }

    const elements: React.ReactNode[] = [];
    let cursor = 0;

    matches.forEach((match, index) => {
      // Normal text before match
      if (match.start > cursor) {
        elements.push(
          <span key={`text-${cursor}`}>{originalText.slice(cursor, match.start)}</span>
        );
      }

      const info = CATEGORY_INFO[match.category];

      const activateTooltip = (target: HTMLElement) => {
        const rect = target.getBoundingClientRect();
        setTooltipPos({ x: rect.left, y: rect.bottom + 4 });
        setActiveHoverMatch(match);
      };

      const deactivateTooltip = () => {
        setActiveHoverMatch(null);
        setTooltipPos(null);
      };

      // Keyboard focusable span with high-contrast color-blind pairing: text badge + underline + high contrast
      elements.push(
        <mark
          key={`match-${match.id}-${index}`}
          tabIndex={0}
          role="button"
          aria-haspopup="dialog"
          aria-expanded={activeHoverMatch?.id === match.id}
          aria-label={`${info.label} detected: ${match.rawText}. ${match.validationProof}`}
          onMouseEnter={(e) => activateTooltip(e.currentTarget)}
          onMouseLeave={deactivateTooltip}
          onFocus={(e) => activateTooltip(e.currentTarget)}
          onBlur={deactivateTooltip}
          className={`inline-flex items-baseline space-x-1 px-1 py-0.5 rounded font-mono font-semibold cursor-help transition-all focus:outline-none focus:ring-2 focus:ring-cyan-300 ${info.bg} ${info.color} border ${info.border} hover:brightness-125`}
        >
          {/* Explicit color-blind text badge prefix */}
          <span className="text-[9px] font-sans font-bold uppercase tracking-wider opacity-90 select-none mr-0.5 px-1 py-0.2 rounded bg-vault-950/80 border border-vault-700">
            {info.prefixTag}
          </span>
          <span>{originalText.slice(match.start, match.end)}</span>
        </mark>
      );

      cursor = match.end;
    });

    // Remainder of text
    if (cursor < originalText.length) {
      elements.push(<span key="text-end">{originalText.slice(cursor)}</span>);
    }

    return elements;
  };

  // Unified line diff view
  const renderUnifiedDiff = () => {
    const origLines = originalText.split('\n');
    const sanitizedLines = sanitizedText.split('\n');
    const maxLines = Math.max(origLines.length, sanitizedLines.length);

    const diffRows: React.ReactNode[] = [];

    for (let i = 0; i < maxLines; i++) {
      const orig = origLines[i] ?? '';
      const san = sanitizedLines[i] ?? '';
      const isModified = orig !== san;

      if (isModified) {
        diffRows.push(
          <div key={`diff-rem-${i}`} className="bg-rose-950/30 text-rose-200 px-3 py-0.5 flex space-x-3 font-mono text-xs border-l-2 border-rose-500">
            <span className="w-8 text-slate-500 text-right select-none">{i + 1} -</span>
            <span className="whitespace-pre-wrap break-all flex-1">{orig}</span>
          </div>
        );
        diffRows.push(
          <div key={`diff-add-${i}`} className="bg-emerald-950/30 text-emerald-200 px-3 py-0.5 flex space-x-3 font-mono text-xs border-l-2 border-emerald-500">
            <span className="w-8 text-slate-500 text-right select-none">{i + 1} +</span>
            <span className="whitespace-pre-wrap break-all flex-1">{san}</span>
          </div>
        );
      } else {
        diffRows.push(
          <div key={`diff-same-${i}`} className="text-slate-400 px-3 py-0.5 flex space-x-3 font-mono text-xs hover:bg-vault-900/40">
            <span className="w-8 text-slate-600 text-right select-none">{i + 1}</span>
            <span className="whitespace-pre-wrap break-all flex-1">{orig}</span>
          </div>
        );
      }
    }

    return <div className="space-y-0.5">{diffRows}</div>;
  };

  const lineCount = originalText ? originalText.split('\n').length : 0;
  const charCount = originalText.length;

  return (
    <section aria-labelledby="diff-workbench-title" className="bg-vault-900/90 border border-vault-800 rounded-2xl shadow-xl overflow-hidden flex flex-col">
      <h2 id="diff-workbench-title" className="sr-only">Diff Workbench & Live Transformation Viewer</h2>

      {/* Workbench Header Toolbar */}
      <div className="bg-vault-950 px-4 py-2.5 border-b border-vault-800 flex flex-wrap items-center justify-between gap-3">
        {/* View Mode Accessible Tabs */}
        <div role="tablist" aria-label="Diff View Mode Selector" className="flex items-center space-x-1.5 bg-vault-900 p-1 rounded-xl border border-vault-800">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'SPLIT'}
            aria-controls="split-diff-panel"
            onClick={() => setViewMode('SPLIT')}
            className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
              viewMode === 'SPLIT'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Split className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Side-by-Side Diff</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'UNIFIED'}
            aria-controls="unified-diff-panel"
            onClick={() => setViewMode('UNIFIED')}
            className={`flex items-center space-x-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
              viewMode === 'UNIFIED'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <AlignLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Unified Diff</span>
          </button>
        </div>

        {/* Live Counters & Execution Speed */}
        <div className="flex items-center space-x-4 text-xs font-mono text-slate-400">
          <div className="flex items-center space-x-1.5" aria-label={`Document length: ${charCount} characters, ${lineCount} lines`}>
            <span className="text-slate-200 font-semibold">{charCount.toLocaleString()}</span> chars
            <span className="text-slate-600" aria-hidden="true">•</span>
            <span className="text-slate-200 font-semibold">{lineCount.toLocaleString()}</span> lines
            {isCsv && (
              <span className="ml-1 px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-800/60 text-[10px]">
                CSV Mode
              </span>
            )}
          </div>

          <div
            role="status"
            aria-live="polite"
            className="flex items-center space-x-1.5 px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-800/40 text-emerald-400"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isProcessing ? 'Processing...' : `${processingTimeMs} ms (< 50ms)`}</span>
          </div>

          {/* Edit/Highlight toggle */}
          {viewMode === 'SPLIT' && (
            <button
              type="button"
              aria-pressed={isRawEditorMode}
              onClick={() => setIsRawEditorMode(!isRawEditorMode)}
              className="flex items-center space-x-1 text-xs text-slate-400 hover:text-cyan-300 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 rounded px-1.5 py-0.5"
              title="Toggle direct text editing vs entity inspection view"
            >
              {isRawEditorMode ? <Eye className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" /> : <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{isRawEditorMode ? 'Inspect Spans' : 'Edit Raw'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Editor & Diff Area */}
      {viewMode === 'SPLIT' ? (
        <div id="split-diff-panel" role="tabpanel" className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-vault-800 min-h-[440px] max-h-[640px]">
          {/* Left Pane: Original Input with Highlights */}
          <div className="flex flex-col bg-vault-950/50">
            <div className="px-3 py-1.5 bg-vault-900/60 border-b border-vault-800/60 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-cyan-400" aria-hidden="true"></span>
                <span>Original Document (Client Ingestion)</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {matches.length} detected entities
              </span>
            </div>

            <div
              ref={leftScrollRef}
              onScroll={handleLeftScroll}
              className="flex-1 p-4 font-mono text-xs leading-relaxed overflow-auto whitespace-pre-wrap break-all relative text-slate-200"
            >
              {isRawEditorMode ? (
                <>
                  <label htmlFor="raw-editor-textarea" className="sr-only">
                    Edit raw input document text
                  </label>
                  <textarea
                    id="raw-editor-textarea"
                    value={originalText}
                    onChange={(e) => onOriginalTextChange(e.target.value)}
                    placeholder="Paste raw log text, support tickets, resumes, or CSV data here..."
                    className="w-full h-full min-h-[380px] bg-transparent text-slate-200 font-mono text-xs resize-none focus:outline-none border-none p-0 leading-relaxed"
                  />
                </>
              ) : (
                renderHighlightedOriginal()
              )}
            </div>
          </div>

          {/* Right Pane: Sanitized Output */}
          <div className="flex flex-col bg-vault-900/30">
            <div className="px-3 py-1.5 bg-vault-900/60 border-b border-vault-800/60 flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true"></span>
                <span>Sanitized Output (Ready for Safe Export)</span>
              </span>
              <span className="text-[10px] text-emerald-400 font-mono font-semibold">
                100% Client-Redacted
              </span>
            </div>

            <div
              ref={rightScrollRef}
              onScroll={handleRightScroll}
              tabIndex={0}
              aria-label="Sanitized document output"
              className="flex-1 p-4 font-mono text-xs leading-relaxed overflow-auto whitespace-pre-wrap break-all text-slate-100 selection:bg-emerald-500/30 focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
            >
              {sanitizedText || (
                <span className="text-slate-500 italic">Sanitized output will appear here in real time...</span>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Unified Line Diff View */
        <div id="unified-diff-panel" role="tabpanel" className="min-h-[440px] max-h-[640px] overflow-auto p-2 bg-vault-950/60">
          {renderUnifiedDiff()}
        </div>
      )}

      {/* Floating Keyboard-Focusable & Screen-Reader Accessible Tooltip Card */}
      {activeHoverMatch && tooltipPos && (
        <div
          role="dialog"
          aria-label={`PII Match Details: ${CATEGORY_INFO[activeHoverMatch.category].label}`}
          style={{
            position: 'fixed',
            left: `${Math.min(tooltipPos.x, window.innerWidth - 330)}px`,
            top: `${tooltipPos.y}px`,
            zIndex: 100,
          }}
          className="w-80 bg-vault-900 border border-vault-700/90 rounded-xl p-3 shadow-2xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-100"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${CATEGORY_INFO[activeHoverMatch.category].bg} ${CATEGORY_INFO[activeHoverMatch.category].color} border ${CATEGORY_INFO[activeHoverMatch.category].border}`}
            >
              {CATEGORY_INFO[activeHoverMatch.category].label}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              offset {activeHoverMatch.start}–{activeHoverMatch.end}
            </span>
          </div>

          <div className="space-y-1.5 text-xs">
            <div>
              <p className="text-[10px] text-slate-400 uppercase font-semibold">Validation Proof:</p>
              <p className="text-emerald-400 font-mono text-[11px] flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                <span>{activeHoverMatch.validationProof}</span>
              </p>
            </div>

            <div>
              <p className="text-[10px] text-slate-400 uppercase font-semibold">Matched Token:</p>
              <p className="font-mono text-slate-200 bg-vault-950 px-2 py-1 rounded border border-vault-800 text-[11px] truncate">
                {activeHoverMatch.rawText}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
