import type { ProfileConfig } from '../types/match';

/**
 * ============================================================================
 * SPORTYBET VIRTUAL FOOTBALL — EXACT CORRECT SCORE PROFILES
 * ============================================================================
 * Edit or add profiles here without changing any analyzer logic.
 *
 * Rules applied by the matcher engine (src/utils/matcher.ts):
 * - All bounds are INCLUSIVE and STRICT (ZERO tolerance).
 * - Example: { min: 1.70, max: 1.71 } accepts 1.70 and 1.71, rejects 1.699 / 1.711 / 1.72.
 * - Set overRange or underRange to `null` if that market is unconstrained ("—").
 * - If a profile defines overRange or underRange, the row MUST contain that odd to match.
 * - Every field (homeOdds, drawOdds, awayOdds, goalLine) must be present or the row is SKIPPED.
 *
 * To add a new profile:
 * 1. Copy one object below and paste it at the end of PROFILES.
 * 2. Give it a unique `id` (e.g. "P7"), `name`, `correctScore`, and exact ranges.
 * 3. Save — the UI, legend, stats tracker, and rule engine update automatically.
 */
export const PROFILES: readonly ProfileConfig[] = [
  {
    id: 'P1',
    name: 'P1 — Home 2-1',
    scriptLabel: 'Home win script',
    description: 'Tight home favorite paired with Under 2.5 in the 1.75–1.85 band.',
    correctScore: '2-1',
    homeRange: { min: 2.2, max: 2.3 },
    drawRange: { min: 3.6, max: 3.7 },
    awayRange: { min: 3.15, max: 3.25 },
    goalLine: 2.5,
    overRange: null,
    underRange: { min: 1.75, max: 1.85 },
  },
  {
    id: 'P2',
    name: 'P2 — Away 1-2 (Over script)',
    scriptLabel: 'Over script',
    description: 'Away edge with high draw price and tight Over 2.5 range (1.65–1.67).',
    correctScore: '1-2',
    homeRange: { min: 3.0, max: 3.05 },
    drawRange: { min: 4.0, max: 4.05 },
    awayRange: { min: 2.2, max: 2.25 },
    goalLine: 2.5,
    overRange: { min: 1.65, max: 1.67 },
    underRange: null,
  },
  {
    id: 'P3',
    name: 'P3 — Away 1-2 (Under script)',
    scriptLabel: 'Under script',
    description: 'Away favorite with lower draw ceiling and Under 2.5 strictly 1.68–1.72.',
    correctScore: '1-2',
    homeRange: { min: 3.15, max: 3.25 },
    drawRange: { min: 3.5, max: 3.6 },
    awayRange: { min: 2.25, max: 2.35 },
    goalLine: 2.5,
    overRange: null,
    underRange: { min: 1.68, max: 1.72 },
  },
  {
    id: 'P4',
    name: 'P4 — Away 1-2 (TSG/SCF twin)',
    scriptLabel: 'TSG/SCF twin',
    description: 'Balanced away edge with narrow draw (3.65–3.70) and Under 2.5 (1.83–1.85).',
    correctScore: '1-2',
    homeRange: { min: 2.85, max: 2.9 },
    drawRange: { min: 3.65, max: 3.7 },
    awayRange: { min: 2.4, max: 2.45 },
    goalLine: 2.5,
    overRange: null,
    underRange: { min: 1.83, max: 1.85 },
  },
  {
    id: 'P5',
    name: 'P5 — Home 1-1 (SVW/MAI twin)',
    scriptLabel: 'SVW/MAI twin',
    description: 'Draw-prone home slight favorite with ultra-tight Under 2.5 (1.70–1.71).',
    correctScore: '1-1',
    homeRange: { min: 2.4, max: 2.45 },
    drawRange: { min: 3.5, max: 3.55 },
    awayRange: { min: 2.95, max: 3.05 },
    goalLine: 2.5,
    overRange: null,
    underRange: { min: 1.7, max: 1.71 },
  },
  {
    id: 'P6',
    name: 'P6 — Home 1-0 (1.5 line)',
    scriptLabel: '1.5 line',
    description: 'Low-line 1.5 match with firm home price and high away underdog odds.',
    correctScore: '1-0',
    homeRange: { min: 2.05, max: 2.15 },
    drawRange: { min: 3.3, max: 3.45 },
    awayRange: { min: 3.8, max: 3.9 },
    goalLine: 1.5,
    overRange: null,
    underRange: null,
  },
] as const;

export function formatRange(range: { min: number; max: number } | null): string {
  if (!range) return '—';
  return `${range.min.toFixed(2)}–${range.max.toFixed(2)}`;
}
