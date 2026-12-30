export type LeagueName =
  | 'England Virtual'
  | 'Germany Virtual'
  | 'France Virtual'
  | 'Spain Virtual'
  | 'Italy Virtual';

export const LEAGUES: readonly LeagueName[] = [
  'England Virtual',
  'Germany Virtual',
  'France Virtual',
  'Spain Virtual',
  'Italy Virtual',
] as const;

/** Inclusive numeric odds range (zero tolerance beyond min/max). */
export interface OddsRange {
  min: number;
  max: number;
}

/**
 * Editable rule profile definition.
 * Any field set to null/undefined is unconstrained (shown as "—" in the UI).
 */
export interface ProfileConfig {
  id: string;
  name: string;
  scriptLabel: string;
  description: string;
  correctScore: string;
  homeRange: OddsRange;
  drawRange: OddsRange;
  awayRange: OddsRange;
  goalLine: number;
  overRange: OddsRange | null;
  underRange: OddsRange | null;
}

export interface MatchRow {
  id: string;
  time: string;
  home: string;
  away: string;
  homeOdds: number | null;
  drawOdds: number | null;
  awayOdds: number | null;
  goalLine: number | null;
  overOdds: number | null;
  underOdds: number | null;
  source: 'ocr' | 'manual' | 'csv' | 'sample';
  /** Optional raw line reference when extracted via OCR */
  rawLine?: string;
}

export type MatchVerdict = 'MATCH' | 'NO_GAME' | 'AMBIGUOUS' | 'SKIPPED';

export interface MatchEvaluation {
  row: MatchRow;
  verdict: MatchVerdict;
  matchedProfiles: ProfileConfig[];
  /** Present only when verdict === 'MATCH' */
  correctScore: string | null;
  /** Short human-readable explanation for UI tooltips / badges */
  reason: string;
}

export type PickStatus = 'Pending' | 'Won' | 'Lost';

export interface HistoryPick {
  id: string;
  time: string;
  home: string;
  away: string;
  homeOdds: number;
  drawOdds: number;
  awayOdds: number;
  goalLine: number;
  overOdds: number | null;
  underOdds: number | null;
  profileIds: string[];
  primaryProfileId: string;
  correctScore: string;
  status: PickStatus;
}

export interface HistoryBoard {
  id: string;
  createdAt: string; // ISO timestamp
  league: LeagueName;
  totalScanned: number;
  exactHitsCount: number;
  skippedCount: number;
  ambiguousCount: number;
  picks: HistoryPick[];
}
