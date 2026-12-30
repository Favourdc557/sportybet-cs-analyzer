import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { deduplicateRows, runBatchScreenshotOcr } from '../utils/ocrParser';
import type { OcrProgress } from '../utils/ocrParser';
import type { MatchRow } from '../types/match';

interface OcrUploaderProps {
  onExtractedRows: (rows: MatchRow[], mode: 'replace' | 'append', dedupe?: boolean) => void;
}

type ItemStatus = 'queued' | 'scanning' | 'done' | 'empty' | 'error';

interface QueuedScreenshot {
  id: string;
  file: File;
  previewUrl: string;
  status: ItemStatus;
  rowsCount: number;
  rawText: string;
  warnings: string[];
  error?: string;
}

export function OcrUploader({ onExtractedRows }: OcrUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [items, setItems] = useState<QueuedScreenshot[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<(OcrProgress & { currentIndex: number; totalFiles: number }) | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [expandedRawId, setExpandedRawId] = useState<string | null>(null);
  const [highContrast, setHighContrast] = useState(true);
  const [autoInvertDark, setAutoInvertDark] = useState(true);
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [uploadMode, setUploadMode] = useState<'replace' | 'append'>('replace');

  const urlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  function createItem(file: File): QueuedScreenshot {
    const previewUrl = URL.createObjectURL(file);
    urlsRef.current.add(previewUrl);
    return {
      id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl,
      status: 'queued',
      rowsCount: 0,
      rawText: '',
      warnings: [],
    };
  }

  function revokeItemUrl(url: string) {
    URL.revokeObjectURL(url);
    urlsRef.current.delete(url);
  }

  async function scanQueue(batchItems: QueuedScreenshot[], mode: 'replace' | 'append') {
    if (batchItems.length === 0) return;

    setError(null);
    setWarnings([]);
    setIsProcessing(true);
    setProgress({
      status: `Preparing ${batchItems.length} screenshot${batchItems.length > 1 ? 's' : ''}…`,
      progress: 0.02,
      currentIndex: 0,
      totalFiles: batchItems.length,
    });

    const batchIdByIndex = batchItems.map((b) => b.id);
    const extractedAll: MatchRow[] = [];
    const batchWarnings: string[] = [];
    let failedCount = 0;

    try {
      await runBatchScreenshotOcr(
        batchItems.map((b) => b.file),
        { highContrast, autoInvertDark },
        {
          onOverallProgress: (p) => setProgress(p),
          onFileStart: (idx) => {
            const targetId = batchIdByIndex[idx];
            setItems((prev) =>
              prev.map((it) => (it.id === targetId ? { ...it, status: 'scanning', error: undefined } : it))
            );
          },
          onFileComplete: (res) => {
            const targetId = batchIdByIndex[res.index];
            if (res.error) {
              failedCount += 1;
            } else {
              extractedAll.push(...res.rows);
            }
            setItems((prev) =>
              prev.map((it) => {
                if (it.id !== targetId) return it;
                return {
                  ...it,
                  status: res.error ? 'error' : res.rows.length > 0 ? 'done' : 'empty',
                  rowsCount: res.rows.length,
                  rawText: res.rawText,
                  warnings: res.warnings,
                  error: res.error,
                };
              })
            );
          },
        }
      );

      let finalRows = extractedAll;
      let dedupRemoved = 0;
      if (removeDuplicates && extractedAll.length > 0) {
        const deduped = deduplicateRows(extractedAll);
        finalRows = deduped.unique;
        dedupRemoved = deduped.removedCount;
      }

      if (finalRows.length > 0) {
        onExtractedRows(finalRows, mode, removeDuplicates);
      }

      if (dedupRemoved > 0) {
        batchWarnings.push(
          `Removed ${dedupRemoved} duplicate row${dedupRemoved > 1 ? 's' : ''} detected across overlapping screenshots.`
        );
      }

      if (failedCount > 0) {
        batchWarnings.push(
          `${failedCount} screenshot${failedCount > 1 ? 's' : ''} failed to scan. Check the cards below and retry or remove them.`
        );
      }

      if (finalRows.length === 0 && failedCount === 0) {
        batchWarnings.push(
          'No match rows were detected in the uploaded screenshots. Try cropping tightly around the odds table, toggling preprocessing options, or using Manual / CSV paste.'
        );
      } else {
        const incomplete = finalRows.filter(
          (r) =>
            r.homeOdds === null ||
            r.drawOdds === null ||
            r.awayOdds === null ||
            r.goalLine === null ||
            r.home === 'HOME?' ||
            r.away === 'AWAY?'
        ).length;
        if (incomplete > 0) {
          batchWarnings.push(
            `${incomplete} extracted row${incomplete > 1 ? 's look' : ' looks'} incomplete. Review and fix amber-highlighted cells below before trusting picks.`
          );
        }
      }

      setWarnings(batchWarnings);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Batch OCR failed. Try fewer screenshots at once or use Manual / CSV entry.'
      );
    } finally {
      setIsProcessing(false);
    }
  }

  function handleFilesSelected(fileList: FileList | File[]) {
    const allFiles = Array.from(fileList);
    if (allFiles.length === 0) return;

    const imageFiles = allFiles.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      setError('Please select valid image files (PNG, JPG, WebP).');
      return;
    }

    if (imageFiles.length < allFiles.length) {
      setError(`Skipped ${allFiles.length - imageFiles.length} non-image file(s).`);
    } else {
      setError(null);
    }

    const newItems = imageFiles.map(createItem);
    const shouldAppend = uploadMode === 'append' && items.length > 0;

    if (!shouldAppend) {
      items.forEach((it) => revokeItemUrl(it.previewUrl));
      setItems(newItems);
      setExpandedRawId(null);
      void scanQueue(newItems, 'replace');
    } else {
      setItems((prev) => [...prev, ...newItems]);
      void scanQueue(newItems, 'append');
    }
  }

  function handleRescanAll() {
    if (items.length === 0 || isProcessing) return;
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        status: 'queued',
        rowsCount: 0,
        rawText: '',
        warnings: [],
        error: undefined,
      }))
    );
    void scanQueue(items, 'replace');
  }

  function handleRemoveItem(id: string) {
    setItems((prev) => {
      const target = prev.find((it) => it.id === id);
      if (target) revokeItemUrl(target.previewUrl);
      return prev.filter((it) => it.id !== id);
    });
    if (expandedRawId === id) setExpandedRawId(null);
  }

  function handleClearScreenshots() {
    items.forEach((it) => revokeItemUrl(it.previewUrl));
    setItems([]);
    setWarnings([]);
    setError(null);
    setProgress(null);
    setExpandedRawId(null);
  }

  const totalExtractedRows = items.reduce((sum, it) => sum + it.rowsCount, 0);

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
          if (e.dataTransfer.files?.length > 0 && !isProcessing) {
            handleFilesSelected(e.dataTransfer.files);
          }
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
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFilesSelected(e.target.files);
            }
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
                ? progress?.status || 'Scanning screenshots…'
                : 'Upload SportyBet "3 Way & O/U" screenshots (no limit)'}
            </p>
            <p className="text-xs text-slate-400">
              Select 1, 6, 10, or more photos at once. Crop tightly around match rows for best OCR accuracy.
            </p>
          </div>

          {!isProcessing && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                id="ocr-upload-btn"
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer"
              >
                {items.length > 0 ? (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    {uploadMode === 'append' ? 'Add More Screenshots' : 'Upload New Batch'}
                  </>
                ) : (
                  'Choose Screenshots'
                )}
              </button>
              {items.length > 0 && (
                <>
                  <button
                    id="ocr-rescan-btn"
                    type="button"
                    onClick={handleRescanAll}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                    Re-scan All ({items.length})
                  </button>
                  <button
                    id="ocr-clear-files-btn"
                    type="button"
                    onClick={handleClearScreenshots}
                    className="flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear Photos
                  </button>
                </>
              )}
            </div>
          )}

          {isProcessing && progress && (
            <div className="mt-2 w-full max-w-sm space-y-1.5">
              <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all duration-200"
                  style={{ width: `${Math.round(progress.progress * 100)}%` }}
                />
              </div>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                {Math.round(progress.progress * 100)}% · Image {Math.min(progress.totalFiles, progress.currentIndex + 1)}/{progress.totalFiles}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* OCR Options */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 px-1">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={highContrast}
              onChange={(e) => setHighContrast(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-600 accent-emerald-500"
            />
            High-contrast
          </label>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoInvertDark}
              onChange={(e) => setAutoInvertDark(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-600 accent-emerald-500"
            />
            Auto-invert dark
          </label>
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={removeDuplicates}
              onChange={(e) => setRemoveDuplicates(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-600 accent-emerald-500"
            />
            Skip duplicates
          </label>
        </div>

        {/* Append vs Replace toggle */}
        <div className="inline-flex rounded-lg border border-slate-800 bg-[#0d1219] p-0.5 text-[11px]">
          <button
            id="ocr-mode-replace"
            type="button"
            onClick={() => setUploadMode('replace')}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
              uploadMode === 'replace' ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Replace board
          </button>
          <button
            id="ocr-mode-append"
            type="button"
            onClick={() => setUploadMode('append')}
            className={`rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
              uploadMode === 'append' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Append batch
          </button>
        </div>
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

      {/* Uploaded Screenshots Batch List */}
      {items.length > 0 && (
        <div className="rounded-lg border border-slate-800 bg-[#0e141c] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2 text-[11px] text-slate-400">
            <span className="font-medium text-slate-200">
              {items.length} screenshot{items.length > 1 ? 's' : ''} queued
            </span>
            <span className="tabular-nums">
              {totalExtractedRows} raw row{totalExtractedRows === 1 ? '' : 's'} detected
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 p-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, idx) => {
              const isExpanded = expandedRawId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-800/90 bg-[#121923] p-2 space-y-2"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={item.previewUrl}
                      alt={`Screenshot ${idx + 1}: ${item.file.name}`}
                      className="h-12 w-14 shrink-0 rounded border border-slate-700 object-cover object-top"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate text-[11px] font-medium text-slate-200" title={item.file.name}>
                        {idx + 1}. {item.file.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.status === 'queued' && (
                          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                            Queued
                          </span>
                        )}
                        {item.status === 'scanning' && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            Scanning…
                          </span>
                        )}
                        {item.status === 'done' && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300 border border-emerald-500/25 tabular-nums">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            {item.rowsCount} row{item.rowsCount === 1 ? '' : 's'}
                          </span>
                        )}
                        {item.status === 'empty' && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300 border border-amber-500/25">
                            No rows
                          </span>
                        )}
                        {item.status === 'error' && (
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300 border border-rose-500/25">
                            Error
                          </span>
                        )}

                        {item.rawText && (
                          <button
                            type="button"
                            onClick={() => setExpandedRawId(isExpanded ? null : item.id)}
                            className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 hover:text-slate-200 cursor-pointer"
                          >
                            Raw
                            {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          </button>
                        )}
                      </div>
                    </div>
                    {!isProcessing && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`Remove ${item.file.name}`}
                        className="shrink-0 rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {item.error && (
                    <p className="text-[10px] text-rose-300">{item.error}</p>
                  )}

                  {isExpanded && item.rawText && (
                    <pre className="max-h-36 overflow-auto rounded bg-slate-950 p-2 font-mono text-[10px] leading-relaxed text-slate-300 border border-slate-800 whitespace-pre-wrap">
                      {item.rawText}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
