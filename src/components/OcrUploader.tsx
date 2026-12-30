import { useRef, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, ImagePlus, Loader2, Sparkles } from 'lucide-react';
import { runScreenshotOcr } from '../utils/ocrParser';
import type { OcrProgress } from '../utils/ocrParser';
import type { MatchRow } from '../types/match';

interface OcrUploaderProps {
  onExtractedRows: (rows: MatchRow[], mode: 'replace' | 'append') => void;
}

export function OcrUploader({ onExtractedRows }: OcrUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [rawText, setRawText] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [highContrast, setHighContrast] = useState(true);
  const [autoInvertDark, setAutoInvertDark] = useState(true);
  const [lastFile, setLastFile] = useState<File | null>(null);

  async function processFile(file: File) {
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }

    setError(null);
    setWarnings([]);
    setRawText('');
    setLastFile(file);

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));

    setIsProcessing(true);
    setProgress({ status: 'Starting OCR…', progress: 0.02 });

    try {
      const result = await runScreenshotOcr(
        file,
        { highContrast, autoInvertDark },
        (p) => setProgress(p)
      );
      setRawText(result.rawText);
      setWarnings(result.warnings);
      if (result.rows.length > 0) {
        onExtractedRows(result.rows, 'replace');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OCR failed. Please try another screenshot or manual entry.');
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void processFile(file);
        }}
        className={`relative rounded-xl border border-dashed p-5 text-center transition-colors ${
          dragging
            ? 'border-emerald-400 bg-emerald-500/10'
            : 'border-slate-700 bg-[#0f141c] hover:border-slate-600'
        }`}
      >
        <input
          ref={inputRef}
          id="ocr-file-input"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void processFile(file);
            e.target.value = '';
          }}
        />

        <div className="flex flex-col items-center gap-2.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-800/80 text-emerald-400 border border-slate-700">
            {isProcessing ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <ImagePlus className="h-5 w-5" />
            )}
          </div>

          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-100">
              {isProcessing
                ? progress?.status || 'Scanning screenshot…'
                : 'Upload SportyBet "3 Way & O/U" screenshot'}
            </p>
            <p className="text-xs text-slate-400">
              Crop tightly around the match rows (Time · Teams · 1/X/2 · Line · O/U) for best OCR accuracy.
            </p>
          </div>

          {!isProcessing && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                id="ocr-upload-btn"
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer"
              >
                Choose Screenshot
              </button>
              {lastFile && (
                <button
                  id="ocr-rescan-btn"
                  type="button"
                  onClick={() => void processFile(lastFile)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                  Re-scan
                </button>
              )}
            </div>
          )}

          {isProcessing && progress && (
            <div className="mt-2 w-full max-w-xs space-y-1.5">
              <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all duration-200"
                  style={{ width: `${Math.round(progress.progress * 100)}%` }}
                />
              </div>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                {Math.round(progress.progress * 100)}%
              </p>
            </div>
          )}
        </div>
      </div>

      {/* OCR Preprocessing Controls */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 px-1">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={highContrast}
            onChange={(e) => setHighContrast(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-600 accent-emerald-500"
          />
          High-contrast boost
        </label>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoInvertDark}
            onChange={(e) => setAutoInvertDark(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-600 accent-emerald-500"
          />
          Auto-invert dark theme
        </label>
        <span className="text-[11px] text-slate-500">
          Runs 100% locally in your browser (Tesseract.js)
        </span>
      </div>

      {/* Errors / Warnings */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {warnings.map((w, idx) => (
        <div
          key={idx}
          className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
          <span>{w}</span>
        </div>
      ))}

      {/* Screenshot thumbnail + raw OCR toggle */}
      {(previewUrl || rawText) && (
        <div className="rounded-lg border border-slate-800 bg-[#0e141c] p-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Uploaded SportyBet screenshot preview"
                  className="h-12 w-20 shrink-0 rounded border border-slate-700 object-cover object-top"
                />
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-slate-200">
                  {lastFile?.name || 'Screenshot'}
                </p>
                <p className="text-[11px] text-slate-400">
                  Always verify OCR decimal digits before locking picks.
                </p>
              </div>
            </div>
            {rawText && (
              <button
                type="button"
                onClick={() => setShowRaw((s) => !s)}
                className="flex shrink-0 items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Raw OCR
                {showRaw ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
          {showRaw && rawText && (
            <pre className="mt-3 max-h-44 overflow-auto rounded-md bg-slate-950 p-2.5 font-mono text-[11px] leading-relaxed text-slate-300 border border-slate-800 whitespace-pre-wrap">
              {rawText}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
