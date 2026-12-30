import type { MatchRow } from '../types/match';

/**
 * Built-in England Virtual sample board (12 rows):
 * - 3 EXACT matches requested for verification:
 *   1) FCA vs SGE -> P1 (2-1)
 *   2) SVW vs MAI -> P5 (1-1)
 *   3) TSG vs SCF -> P4 (1-2)
 * - 8 deliberate near-misses (must ALL return NO GAME)
 * - 1 incomplete row with missing goal line (must be SKIPPED)
 */
export function createSampleBoard(): MatchRow[] {
  const rows: Omit<MatchRow, 'id' | 'source'>[] = [
    {
      time: '14:00',
      home: 'FCA',
      away: 'SGE',
      homeOdds: 2.25,
      drawOdds: 3.66,
      awayOdds: 3.19,
      goalLine: 2.5,
      overOdds: 2.02,
      underOdds: 1.8,
    },
    {
      time: '14:00',
      home: 'ARS',
      away: 'TOT',
      // Near-miss of P1: Home 2.31 is 0.01 above 2.30
      homeOdds: 2.31,
      drawOdds: 3.66,
      awayOdds: 3.19,
      goalLine: 2.5,
      overOdds: 2.01,
      underOdds: 1.8,
    },
    {
      time: '14:00',
      home: 'CHE',
      away: 'MCI',
      // Near-miss of P3: Under 1.74 when P3 needs 1.68–1.72
      homeOdds: 3.2,
      drawOdds: 3.55,
      awayOdds: 2.3,
      goalLine: 2.5,
      overOdds: 2.1,
      underOdds: 1.74,
    },
    {
      time: '14:00',
      home: 'SVW',
      away: 'MAI',
      // EXACT P5 hit -> 1-1
      homeOdds: 2.42,
      drawOdds: 3.54,
      awayOdds: 2.99,
      goalLine: 2.5,
      overOdds: 2.13,
      underOdds: 1.71,
    },
    {
      time: '14:00',
      home: 'WHU',
      away: 'AVL',
      // Near-miss of P5: Under 1.72 is 0.01 above 1.71
      homeOdds: 2.42,
      drawOdds: 3.54,
      awayOdds: 2.99,
      goalLine: 2.5,
      overOdds: 2.11,
      underOdds: 1.72,
    },
    {
      time: '14:00',
      home: 'MUN',
      away: 'LIV',
      // Near-miss of P2: Draw 4.06 is 0.01 above 4.05
      homeOdds: 3.02,
      drawOdds: 4.06,
      awayOdds: 2.22,
      goalLine: 2.5,
      overOdds: 1.66,
      underOdds: 2.24,
    },
    {
      time: '14:00',
      home: 'TSG',
      away: 'SCF',
      // EXACT P4 hit -> 1-2
      homeOdds: 2.88,
      drawOdds: 3.67,
      awayOdds: 2.44,
      goalLine: 2.5,
      overOdds: 1.98,
      underOdds: 1.84,
    },
    {
      time: '14:00',
      home: 'NEW',
      away: 'BHA',
      // Near-miss of P4: Under 1.86 is 0.01 above 1.85
      homeOdds: 2.88,
      drawOdds: 3.67,
      awayOdds: 2.44,
      goalLine: 2.5,
      overOdds: 1.95,
      underOdds: 1.86,
    },
    {
      time: '14:00',
      home: 'EVE',
      away: 'WOL',
      // Near-miss of P6: Line 2.5 instead of 1.5
      homeOdds: 2.1,
      drawOdds: 3.38,
      awayOdds: 3.85,
      goalLine: 2.5,
      overOdds: 2.08,
      underOdds: 1.76,
    },
    {
      time: '14:00',
      home: 'BRE',
      away: 'CRY',
      // Near-miss of P6: Away 3.91 is 0.01 above 3.90
      homeOdds: 2.1,
      drawOdds: 3.38,
      awayOdds: 3.91,
      goalLine: 1.5,
      overOdds: 1.42,
      underOdds: 2.85,
    },
    {
      time: '14:00',
      home: 'FUL',
      away: 'BOU',
      // Wrong line (3.5)
      homeOdds: 1.85,
      drawOdds: 3.95,
      awayOdds: 3.7,
      goalLine: 3.5,
      overOdds: 2.35,
      underOdds: 1.61,
    },
    {
      time: '14:00',
      home: 'LEE',
      away: 'NOT',
      // Missing goal line -> must be SKIPPED
      homeOdds: 2.25,
      drawOdds: 3.65,
      awayOdds: 3.2,
      goalLine: null,
      overOdds: null,
      underOdds: null,
    },
  ];

  return rows.map((row, index) => ({
    ...row,
    id: `sample-${index + 1}-${Date.now()}`,
    source: 'sample',
  }));
}
