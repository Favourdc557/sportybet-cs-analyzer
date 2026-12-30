import { PROFILES } from '../config/profiles';
import type { MatchEvaluation, MatchRow, OddsRange, ProfileConfig } from '../types/match';

/**
 * Scales a finite decimal number to integer millionths so boundary comparisons
 * like 1.71 <= 1.71 or 2.20 >= 2.20 are immune to IEEE-754 floating-point drift,
 * while maintaining ZERO tolerance (e.g. 1.7101 > 1.71 is still rejected).
 */
function toMicros(value: number): number {
  return Math.round(value * 1_000_000);
}

function isValidNumber(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function isInRange(value: number | null, range: OddsRange): boolean {
  if (!isValidNumber(value)) return false;
  const scaled = toMicros(value);
  return scaled >= toMicros(range.min) && scaled <= toMicros(range.max);
}

export function isExactLine(value: number | null, targetLine: number): boolean {
  if (!isValidNumber(value)) return false;
  return toMicros(value) === toMicros(targetLine);
}

export function matchesProfile(row: MatchRow, profile: ProfileConfig): boolean {
  if (!isInRange(row.homeOdds, profile.homeRange)) return false;
  if (!isInRange(row.drawOdds, profile.drawRange)) return false;
  if (!isInRange(row.awayOdds, profile.awayRange)) return false;
  if (!isExactLine(row.goalLine, profile.goalLine)) return false;

  if (profile.overRange !== null && !isInRange(row.overOdds, profile.overRange)) {
    return false;
  }

  if (profile.underRange !== null && !isInRange(row.underOdds, profile.underRange)) {
    return false;
  }

  return true;
}

/**
 * Evaluates one match row against all configured profiles strictly.
 * Never suggests near-misses.
 */
export function evaluateMatch(
  row: MatchRow,
  profiles: readonly ProfileConfig[] = PROFILES
): MatchEvaluation {
  const missingFields: string[] = [];

  if (!row.home.trim()) missingFields.push('Home');
  if (!row.away.trim()) missingFields.push('Away');
  if (!isValidNumber(row.homeOdds)) missingFields.push('1');
  if (!isValidNumber(row.drawOdds)) missingFields.push('X');
  if (!isValidNumber(row.awayOdds)) missingFields.push('2');
  if (!isValidNumber(row.goalLine)) missingFields.push('Line');

  if (missingFields.length > 0) {
    return {
      row,
      verdict: 'SKIPPED',
      matchedProfiles: [],
      correctScore: null,
      reason: `Skipped — missing data (${missingFields.join(', ')})`,
    };
  }

  // If the line is 2.5 (or any line with O/U profiles) and both Over & Under are blank,
  // check whether any profile can actually match without O/U. If not, treat as missing data.
  const lineRequiresOU =
    isValidNumber(row.goalLine) &&
    profiles.some(
      (p) => isExactLine(row.goalLine, p.goalLine) && (p.overRange !== null || p.underRange !== null)
    ) &&
    !profiles.some(
      (p) => isExactLine(row.goalLine, p.goalLine) && p.overRange === null && p.underRange === null
    );

  if (lineRequiresOU && !isValidNumber(row.overOdds) && !isValidNumber(row.underOdds)) {
    return {
      row,
      verdict: 'SKIPPED',
      matchedProfiles: [],
      correctScore: null,
      reason: 'Skipped — missing Over/Under odds',
    };
  }

  const matchedProfiles = profiles.filter((profile) => matchesProfile(row, profile));

  if (matchedProfiles.length === 0) {
    return {
      row,
      verdict: 'NO_GAME',
      matchedProfiles: [],
      correctScore: null,
      reason: 'NO GAME',
    };
  }

  const uniqueScores = Array.from(new Set(matchedProfiles.map((p) => p.correctScore)));

  if (uniqueScores.length > 1) {
    return {
      row,
      verdict: 'AMBIGUOUS',
      matchedProfiles,
      correctScore: null,
      reason: `AMBIGUOUS — skip (${matchedProfiles.map((p) => `${p.id}:${p.correctScore}`).join(', ')})`,
    };
  }

  const correctScore = uniqueScores[0];
  const ids = matchedProfiles.map((p) => p.id).join(' + ');

  return {
    row,
    verdict: 'MATCH',
    matchedProfiles,
    correctScore,
    reason: matchedProfiles.length === 1 ? `Exact ${ids} match` : `Shared score (${ids})`,
  };
}

export function evaluateBoard(
  rows: readonly MatchRow[],
  profiles: readonly ProfileConfig[] = PROFILES
): MatchEvaluation[] {
  return rows.map((row) => evaluateMatch(row, profiles));
}

export function summarizeEvaluations(evaluations: readonly MatchEvaluation[]) {
  let hits = 0;
  let noGame = 0;
  let ambiguous = 0;
  let skipped = 0;

  for (const ev of evaluations) {
    if (ev.verdict === 'MATCH') hits += 1;
    else if (ev.verdict === 'NO_GAME') noGame += 1;
    else if (ev.verdict === 'AMBIGUOUS') ambiguous += 1;
    else skipped += 1;
  }

  return {
    total: evaluations.length,
    hits,
    noGame,
    ambiguous,
    skipped,
  };
}
