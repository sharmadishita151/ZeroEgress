import React, { useRef, useState } from 'react';
import { UploadCloud, FileText, CheckCircle2, X } from 'lucide-react';

interface FileDropzoneProps {
  onFileLoaded: (content: string, fileName: string, format: 'TEXT' | 'CSV') => void;
  activeFile: { name: string; size: number; format: 'TEXT' | 'CSV' } | null;
  onClearFile: () => void;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  onFileLoaded,
  activeFile,
  onClearFile,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileProcess = (file: File) => {
    if (!file) return;

    const isCsv = file.name.endsWith('.csv') || file.type.includes('csv');
    const isTxt = file.name.endsWith('.txt') || file.type.includes('text') || file.name.endsWith('.log');

    if (!isCsv && !isTxt) {
      alert('Only .txt, .csv, and .log files are supported for client-side sanitization.');
      return;
    }

    // 100% Client-Side Reading via browser FileReader
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (typeof content === 'string') {
        onFileLoaded(content, file.name, isCsv ? 'CSV' : 'TEXT');
      }
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (activeFile) {
    return (
      <section aria-labelledby="active-file-heading" className="bg-cyan-950/20 border border-cyan-800/40 rounded-xl p-3 flex items-center justify-between">
        <h2 id="active-file-heading" className="sr-only">Loaded Document File</h2>
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <FileText className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-semibold text-white">{activeFile.name}</span>
              <span className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-cyan-900/50 text-cyan-300 border border-cyan-700/60">
                {activeFile.format}
              </span>
              <span className="text-xs text-slate-400 font-mono">{formatFileSize(activeFile.size)}</span>
            </div>
            <p className="text-[11px] text-emerald-400 flex items-center space-x-1 mt-0.5">
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
              <span>Loaded locally into browser memory (0 network bytes)</span>
            </p>
          </div>
        </div>

        <button
          onClick={onClearFile}
          aria-label={`Remove loaded file: ${activeFile.name}`}
          title="Remove active file"
          className="p-1.5 rounded-lg hover:bg-vault-800 text-slate-400 hover:text-rose-400 transition-colors focus:outline-none focus:ring-2 focus:ring-rose-400"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    );
  }

  return (
    <section aria-labelledby="file-dropzone-heading">
      <h2 id="file-dropzone-heading" className="sr-only">Document File Upload Dropzone</h2>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload document file. Click or drag and drop a .txt, .csv, or .log file up to 10MB"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
          isDragging
            ? 'border-cyan-400 bg-cyan-950/30'
            : 'border-vault-800 hover:border-vault-700 bg-vault-900/30 hover:bg-vault-900/50'
        }`}
      >
        <label htmlFor="file-upload-input" className="sr-only">
          Upload .txt, .csv, or .log document file
        </label>
        <input
          id="file-upload-input"
          ref={fileInputRef}
          type="file"
          accept=".txt,.csv,.log"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileProcess(e.target.files[0]);
            }
          }}
        />
        <div className="flex items-center justify-center space-x-3 pointer-events-none">
          <UploadCloud className="w-6 h-6 text-cyan-400 animate-pulse" aria-hidden="true" />
          <div className="text-left">
            <p className="text-xs font-semibold text-slate-200">
              Drag & drop raw <span className="text-cyan-300">.txt</span> or <span className="text-cyan-300">.csv</span> file, or <span className="underline decoration-cyan-400">browse</span>
            </p>
            <p className="text-[10px] text-slate-400">
              100% processed locally in browser via FileReader. Up to 10MB supported.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
