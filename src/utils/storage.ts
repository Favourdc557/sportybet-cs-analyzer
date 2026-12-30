import type { HistoryBoard, LeagueName, PickStatus } from '../types/match';

const HISTORY_KEY = 'sportybet_cs_analyzer_history_v1';
const LEAGUE_KEY = 'sportybet_cs_analyzer_league_v1';

export function loadHistory(): HistoryBoard[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(boards: HistoryBoard[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(boards));
  } catch {
    // Ignore storage quota errors silently in restricted browsers
  }
}

export function updatePickStatus(
  boards: HistoryBoard[],
  boardId: string,
  pickId: string,
  status: PickStatus
): HistoryBoard[] {
  return boards.map((board) => {
    if (board.id !== boardId) return board;
    return {
      ...board,
      picks: board.picks.map((pick) => (pick.id === pickId ? { ...pick, status } : pick)),
    };
  });
}

export function deleteBoard(boards: HistoryBoard[], boardId: string): HistoryBoard[] {
  return boards.filter((b) => b.id !== boardId);
}

export function loadSelectedLeague(): LeagueName {
  try {
    const raw = localStorage.getItem(LEAGUE_KEY);
    if (
      raw === 'England Virtual' ||
      raw === 'Germany Virtual' ||
      raw === 'France Virtual' ||
      raw === 'Spain Virtual' ||
      raw === 'Italy Virtual'
    ) {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'England Virtual';
}

export function saveSelectedLeague(league: LeagueName): void {
  try {
    localStorage.setItem(LEAGUE_KEY, league);
  } catch {
    // ignore
  }
}
