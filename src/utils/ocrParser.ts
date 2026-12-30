import { createWorker, PSM } from 'tesseract.js';
import type { MatchRow } from '../types/match';

export interface OcrProgress {
  status: string;
  progress: number; // 0 to 1
}

export interface OcrResult {
  rows: MatchRow[];
  rawText: string;
  warnings: string[];
}

export interface PreprocessOptions {
  /** Increase contrast & convert to crisp grayscale (recommended for dark SportyBet screenshots) */
  highContrast: boolean;
  /** Automatically invert dark-background screenshots so text is dark on white (best for Tesseract) */
  autoInvertDark: boolean;
}

/**
 * Generates a clean preprocessed canvas data URL to improve Tesseract accuracy
 * on dense mobile SportyBet "3 Way & O/U" screenshots.
 */
async function preprocessImage(file: File, options: PreprocessOptions): Promise<string> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load screenshot image.'));
      el.src = bitmapUrl;
    });

    // Upscale narrow mobile screenshots so digits remain sharp for OCR
    const targetMinWidth = 1400;
    const scale = img.width < targetMinWidth ? Math.min(2.5, targetMinWidth / img.width) : 1;
    const width = Math.round(img.width * scale);
    const height = Math.round(img.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    if (options.highContrast || options.autoInvertDark) {
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      // Measure average luminance to detect dark-mode boards
      let lumSum = 0;
      const sampleStep = 16;
      let count = 0;
      for (let i = 0; i < data.length; i += 4 * sampleStep) {
        lumSum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        count += 1;
      }
      const avgLum = count > 0 ? lumSum / count : 255;
      const shouldInvert = options.autoInvertDark && avgLum < 120;

      for (let i = 0; i < data.length; i += 4) {
        let gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        if (shouldInvert) {
          gray = 255 - gray;
        }
        if (options.highContrast) {
          // Gentle contrast stretch keeping anti-aliased decimal points intact
          const contrasted = (gray - 128) * 1.45 + 128;
          gray = Math.max(0, Math.min(255, contrasted));
        }
        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
        data[i + 3] = 255;
      }

      ctx.putImageData(imageData, 0, 0);
    }

    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

/**
 * Normalizes a numeric token from OCR without inventing missing digits.
 */
export function parseNumberToken(raw: string | undefined | null): number | null {
  if (!raw) return null;
  let cleaned = raw
    .trim()
    .replace(/[Oo]/g, '0')
    .replace(/[Il|]/g, '1')
    .replace(/,/g, '.')
    .replace(/[^\d.]/g, '');

  if (!cleaned) return null;
  // Reject malformed strings with multiple dots unless it's clearly a trailing dot
  if ((cleaned.match(/\./g) || []).length > 1) {
    cleaned = cleaned.replace(/\.+$/, '');
    if ((cleaned.match(/\./g) || []).length > 1) return null;
  }

  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function isLikelyGoalLine(num: number): boolean {
  return num === 0.5 || num === 1.5 || num === 2.5 || num === 3.5 || num === 4.5 || num === 5.5;
}

function extractTime(line: string): { time: string; rest: string } {
  const timeMatch = line.match(/\b([0-2]?\d[:.][0-5]\d)\b/);
  if (timeMatch) {
    const time = timeMatch[1].replace('.', ':');
    const rest = (line.slice(0, timeMatch.index) + ' ' + line.slice((timeMatch.index ?? 0) + timeMatch[0].length)).trim();
    return { time, rest };
  }
  return { time: '', rest: line };
}

function cleanTeamName(raw: string): string {
  return raw
    .replace(/[[\]|{}<>_+=~`'"“”‘’]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[-–—:./]+|[-–—:./]+$/g, '')
    .trim();
}

function splitTeams(text: string): [string, string] {
  const cleaned = cleanTeamName(text);
  if (!cleaned) return ['', ''];

  // Explicit separators commonly seen in SportyBet boards
  const sepMatch = cleaned.split(/\s+(?:vs\.?|v\.?|-|–|—)\s+/i);
  if (sepMatch.length >= 2) {
    return [cleanTeamName(sepMatch[0]), cleanTeamName(sepMatch.slice(1).join(' '))];
  }

  // Fallback for two 2-4 letter abbreviations like "FCA SGE" or "SVW MAI"
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length === 2) {
    return [tokens[0], tokens[1]];
  }
  if (tokens.length > 2) {
    const mid = Math.ceil(tokens.length / 2);
    return [tokens.slice(0, mid).join(' '), tokens.slice(mid).join(' ')];
  }
  return [cleaned, ''];
}

/**
 * Extracts structured odds tuple (1, X, 2, goalLine, over, under) from a list of numeric tokens.
 */
function assignOddsTuple(numbers: number[]): {
  homeOdds: number | null;
  drawOdds: number | null;
  awayOdds: number | null;
  goalLine: number | null;
  overOdds: number | null;
  underOdds: number | null;
} {
  // Standard SportyBet order: 1 | X | 2 | Line | Over | Under
  const homeOdds = numbers[0] ?? null;
  const drawOdds = numbers[1] ?? null;
  const awayOdds = numbers[2] ?? null;

  let goalLine: number | null = numbers[3] ?? null;
  let overOdds: number | null = numbers[4] ?? null;
  let underOdds: number | null = numbers[5] ?? null;

  // If 4th token isn't a goal line, scan remaining tokens for a valid .5 line
  if (goalLine !== null && !isLikelyGoalLine(goalLine)) {
    const lineIdx = numbers.findIndex((n, idx) => idx >= 3 && isLikelyGoalLine(n));
    if (lineIdx !== -1) {
      goalLine = numbers[lineIdx];
      overOdds = numbers[lineIdx + 1] ?? null;
      underOdds = numbers[lineIdx + 2] ?? null;
    } else if (numbers.length === 5 && isLikelyGoalLine(numbers[2])) {
      // Shifted/missing away odds guard
      goalLine = null;
      overOdds = numbers[3] ?? null;
      underOdds = numbers[4] ?? null;
    }
  }

  return { homeOdds, drawOdds, awayOdds, goalLine, overOdds, underOdds };
}

/**
 * Parses raw OCR text lines from SportyBet vFootball "3 Way & O/U" boards.
 * Supports both:
 *   Single-line:  "14:00 FCA vs SGE 2.25 3.66 3.19 2.5 2.02 1.80"
 *   Two-line:     "14:00 FCA vs SGE"  followed by  "2.25 3.66 3.19 2.5 2.02 1.80"
 */
export function parseOcrText(rawText: string, idPrefix = `ocr-${Date.now()}`): { rows: MatchRow[]; warnings: string[] } {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/[|¦]+/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 3);

  const ignoreHeaderRegex = /^(?:time|match|3\s*way|o\/u|goals|home|away|over|under|sportybet|virtual|live|more|id\b)/i;

  const rows: MatchRow[] = [];
  const warnings: string[] = [];

  const decimalRegex = /\b\d{1,2}[.,]\d{1,2}\b/g;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (ignoreHeaderRegex.test(line) && (line.match(decimalRegex) || []).length < 3) {
      continue;
    }

    const decimalMatches = line.match(decimalRegex) || [];

    // Case 1: Single line contains both teams and >= 3 odds
    if (decimalMatches.length >= 3) {
      const firstOddsIdx = line.search(decimalRegex);
      const prefix = line.slice(0, firstOddsIdx).trim();
      const { time, rest } = extractTime(prefix);
      const [home, away] = splitTeams(rest);

      const nums = decimalMatches
        .map((tok) => parseNumberToken(tok))
        .filter((n): n is number => n !== null);

      const tuple = assignOddsTuple(nums);

      // Ignore obvious UI noise lines with zero team text and < 4 numbers
      if (!home && !away && nums.length < 4) continue;

      rows.push({
        id: `${idPrefix}-${rows.length}-${Math.random().toString(36).slice(2, 6)}`,
        time,
        home: home || 'HOME?',
        away: away || 'AWAY?',
        ...tuple,
        source: 'ocr',
        rawLine: line,
      });
      continue;
    }

    // Case 2: Mobile multi-line layout — current line has team text, next line has odds
    const nextLine = lines[i + 1];
    if (nextLine) {
      const nextDecimals = nextLine.match(decimalRegex) || [];
      const hasLetters = /[A-Za-z]{2,}/.test(line);
      if (hasLetters && nextDecimals.length >= 3) {
        const { time, rest } = extractTime(line);
        const [home, away] = splitTeams(rest);
        const nums = nextDecimals
          .map((tok) => parseNumberToken(tok))
          .filter((n): n is number => n !== null);

        // Sometimes SportyBet wraps the Away team onto line i+1 before odds
        const firstOddsIdx = nextLine.search(decimalRegex);
        const nextPrefix = cleanTeamName(nextLine.slice(0, firstOddsIdx));
        const finalHome = home || 'HOME?';
        const finalAway = away || nextPrefix || 'AWAY?';

        const tuple = assignOddsTuple(nums);

        rows.push({
          id: `${idPrefix}-${rows.length}-${Math.random().toString(36).slice(2, 6)}`,
          time,
          home: finalHome,
          away: finalAway,
          ...tuple,
          source: 'ocr',
          rawLine: `${line} | ${nextLine}`,
        });
        i += 1; // Consume paired odds line
      }
    }
  }

  if (rows.length === 0) {
    warnings.push(
      'No match rows were detected automatically. Try cropping tightly around the odds table, toggling high-contrast preprocessing, or entering rows manually / via CSV paste.'
    );
  } else {
    const incomplete = rows.filter(
      (r) =>
        r.homeOdds === null ||
        r.drawOdds === null ||
        r.awayOdds === null ||
        r.goalLine === null ||
        r.home === 'HOME?' ||
        r.away === 'AWAY?'
    ).length;
    if (incomplete > 0) {
      warnings.push(
        `${incomplete} extracted row${incomplete > 1 ? 's look' : ' looks'} incomplete. Please review and fix highlighted values before trusting the result.`
      );
    }
  }

  return { rows, warnings };
}

export interface BatchFileResult {
  index: number;
  file: File;
  rows: MatchRow[];
  rawText: string;
  warnings: string[];
  error?: string;
}

export interface BatchOcrCallbacks {
  onOverallProgress?: (p: OcrProgress & { currentIndex: number; totalFiles: number }) => void;
  onFileStart?: (index: number, file: File) => void;
  onFileComplete?: (result: BatchFileResult) => void;
}

/**
 * Generates a canonical signature for a match row to detect overlapping duplicate rows
 * when users upload multiple screenshots from the same board.
 */
export function matchRowSignature(row: MatchRow): string {
  const n = (v: number | null) => (v === null ? '' : v.toFixed(2));
  return [
    row.time.trim(),
    row.home.trim().toUpperCase(),
    row.away.trim().toUpperCase(),
    n(row.homeOdds),
    n(row.drawOdds),
    n(row.awayOdds),
    row.goalLine === null ? '' : row.goalLine.toFixed(1),
    n(row.overOdds),
    n(row.underOdds),
  ].join('|');
}

export function deduplicateRows(rows: MatchRow[]): { unique: MatchRow[]; removedCount: number } {
  const seen = new Set<string>();
  const unique: MatchRow[] = [];
  let removedCount = 0;

  for (const row of rows) {
    const sig = matchRowSignature(row);
    // Do not deduplicate clearly incomplete placeholder rows
    const isPlaceholder = row.home === 'HOME?' || row.away === 'AWAY?' || (!row.home.trim() && !row.away.trim());
    if (!isPlaceholder && seen.has(sig)) {
      removedCount += 1;
      continue;
    }
    seen.add(sig);
    unique.push(row);
  }

  return { unique, removedCount };
}

/**
 * Runs browser-based Tesseract.js OCR across any number of screenshots sequentially,
 * reusing a single worker instance for fast batch processing and low memory usage.
 */
export async function runBatchScreenshotOcr(
  files: File[],
  options: PreprocessOptions,
  callbacks?: BatchOcrCallbacks
): Promise<BatchFileResult[]> {
  if (files.length === 0) return [];

  const totalFiles = files.length;
  let activeFileIdx = 0;

  callbacks?.onOverallProgress?.({
    status: 'Loading OCR engine…',
    progress: 0.05,
    currentIndex: 0,
    totalFiles,
  });

  const worker = await createWorker('eng', 1, {
    logger: (msg) => {
      if (msg.status === 'recognizing text') {
        const baseProgress = 0.08 + (activeFileIdx / totalFiles) * 0.9;
        const fileSlice = (1 / totalFiles) * 0.9;
        callbacks?.onOverallProgress?.({
          status: `Image ${activeFileIdx + 1} of ${totalFiles} — Reading odds table…`,
          progress: Math.min(0.99, baseProgress + msg.progress * fileSlice),
          currentIndex: activeFileIdx,
          totalFiles,
        });
      }
    },
  });

  const results: BatchFileResult[] = [];
  const batchStamp = Date.now();

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      preserve_interword_spaces: '1',
    });

    for (let i = 0; i < totalFiles; i += 1) {
      activeFileIdx = i;
      const file = files[i];
      callbacks?.onFileStart?.(i, file);
      callbacks?.onOverallProgress?.({
        status: `Image ${i + 1} of ${totalFiles} — Preparing…`,
        progress: Math.min(0.99, 0.08 + (i / totalFiles) * 0.9),
        currentIndex: i,
        totalFiles,
      });

      try {
        const processedDataUrl = await preprocessImage(file, options);
        const { data } = await worker.recognize(processedDataUrl);
        const rawText = data.text || '';
        const parsed = parseOcrText(rawText, `ocr-${batchStamp}-${i}`);
        const fileResult: BatchFileResult = {
          index: i,
          file,
          rows: parsed.rows,
          rawText,
          warnings: parsed.warnings,
        };
        results.push(fileResult);
        callbacks?.onFileComplete?.(fileResult);
      } catch (err) {
        const fileResult: BatchFileResult = {
          index: i,
          file,
          rows: [],
          rawText: '',
          warnings: [],
          error: err instanceof Error ? err.message : 'Failed to scan this image.',
        };
        results.push(fileResult);
        callbacks?.onFileComplete?.(fileResult);
      }
    }

    callbacks?.onOverallProgress?.({
      status: `Done — scanned ${totalFiles} image${totalFiles > 1 ? 's' : ''}`,
      progress: 1,
      currentIndex: totalFiles - 1,
      totalFiles,
    });
    return results;
  } finally {
    await worker.terminate();
  }
}

/**
 * Runs browser-based Tesseract.js OCR on a single screenshot file.
 */
export async function runScreenshotOcr(
  file: File,
  options: PreprocessOptions,
  onProgress?: (p: OcrProgress) => void
): Promise<OcrResult> {
  const [res] = await runBatchScreenshotOcr([file], options, {
    onOverallProgress: (p) => onProgress?.({ status: p.status, progress: p.progress }),
  });
  if (res?.error) throw new Error(res.error);
  return {
    rows: res?.rows ?? [],
    rawText: res?.rawText ?? '',
    warnings: res?.warnings ?? [],
  };
}

/**
 * Parses bulk CSV, TSV, semicolon-separated, or space-separated lines.
 * Expected columns:
 *   Time, Home, Away, 1, X, 2, Line, Over, Under
 * Also gracefully accepts optional header row.
 */
export function parseBulkCsv(input: string): { rows: MatchRow[]; errors: string[] } {
  const lines = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows: MatchRow[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    // Skip header row
    if (
      idx === 0 &&
      /^(time|kickoff|date)\b/i.test(line) &&
      /\b(home|away|line|over|under)\b/i.test(line)
    ) {
      return;
    }

    // Detect delimiter: comma, tab, semicolon, or pipe
    let parts: string[] = [];
    if (line.includes('\t')) parts = line.split('\t');
    else if (line.includes(',')) parts = line.split(',');
    else if (line.includes(';')) parts = line.split(';');
    else if (line.includes('|')) parts = line.split('|');
    else {
      // Fall back to smart OCR line parser for space-separated pastes
      const fallback = parseOcrText(line).rows[0];
      if (fallback) {
        rows.push({ ...fallback, source: 'csv', id: `csv-${Date.now()}-${idx}` });
        return;
      }
      errors.push(`Line ${idx + 1}: Could not parse "${line}"`);
      return;
    }

    parts = parts.map((p) => p.trim());
    if (parts.length < 6) {
      errors.push(`Line ${idx + 1}: Expected at least 6 columns (Time, Home, Away, 1, X, 2, Line, Over, Under).`);
      return;
    }

    // Support both 9-column (with Time) and 8-column (without Time)
    const firstLooksLikeTime = /^\d{1,2}[:.]\d{2}$/.test(parts[0]) || parts[0] === '';
    const offset = firstLooksLikeTime ? 0 : -1;

    const time = offset === 0 ? parts[0].replace('.', ':') : '';
    const home = parts[1 + offset] ?? '';
    const away = parts[2 + offset] ?? '';
    const homeOdds = parseNumberToken(parts[3 + offset]);
    const drawOdds = parseNumberToken(parts[4 + offset]);
    const awayOdds = parseNumberToken(parts[5 + offset]);
    const goalLine = parseNumberToken(parts[6 + offset]);
    const overOdds = parseNumberToken(parts[7 + offset]);
    const underOdds = parseNumberToken(parts[8 + offset]);

    rows.push({
      id: `csv-${Date.now()}-${idx}`,
      time,
      home,
      away,
      homeOdds,
      drawOdds,
      awayOdds,
      goalLine,
      overOdds,
      underOdds,
      source: 'csv',
    });
  });

  return { rows, errors };
}
