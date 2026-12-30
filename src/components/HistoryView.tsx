import { useState } from 'react';
import { Trash2, Clock, CheckCircle2, XCircle } from 'lucide-react';
import type { HistoryBoard, PickStatus } from '../types/match';

interface HistoryViewProps {
  boards: HistoryBoard[];
  onSetPickStatus: (boardId: string, pickId: string, status: PickStatus) => void;
  onDeleteBoard: (boardId: string) => void;
  onClearAll: () => void;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function HistoryView({
  boards,
  onSetPickStatus,
  onDeleteBoard,
  onClearAll,
}: HistoryViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | PickStatus>('ALL');

  const filteredBoards = boards
    .map((b) => ({
      ...b,
      visiblePicks:
        statusFilter === 'ALL' ? b.picks : b.picks.filter((p) => p.status === statusFilter),
    }))
    .filter((b) => statusFilter === 'ALL' || b.visiblePicks.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Saved Board History</h2>
          <p className="text-xs text-slate-400">
            Stored locally in your browser. Mark picks as Won, Lost, or Pending to update stats.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-800 bg-[#111720] p-1">
            {(['ALL', 'Pending', 'Won', 'Lost'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {status === 'ALL' ? 'All' : status}
              </button>
            ))}
          </div>

          {boards.length > 0 && (
            <button
              id="clear-history-btn"
              type="button"
              onClick={() => {
                if (window.confirm('Clear all saved board history? This cannot be undone.')) {
                  onClearAll();
                }
              }}
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {filteredBoards.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#111720] px-4 py-12 text-center">
          <p className="text-sm font-medium text-slate-300">
            {boards.length === 0 ? 'No boards saved yet' : `No ${statusFilter.toLowerCase()} picks found`}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Analyze a match board and tap &ldquo;Save Board&rdquo; to track outcomes here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBoards.map((board) => (
            <article
              key={board.id}
              className="rounded-xl border border-slate-800 bg-[#111720] overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0e141c] px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-200">{board.league}</span>
                  <span className="text-slate-600">·</span>
                  <span className="text-slate-400">{formatDateTime(board.createdAt)}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] tabular-nums text-slate-300">
                    {board.totalScanned} scanned
                  </span>
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] tabular-nums text-emerald-300 border border-emerald-500/25">
                    {board.exactHitsCount} hit{board.exactHitsCount === 1 ? '' : 's'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteBoard(board.id)}
                  aria-label="Delete saved board"
                  className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {board.visiblePicks.length === 0 ? (
                <p className="px-4 py-3 text-xs text-slate-500">
                  No qualifying picks on this board (NO EXACT MATCH).
                </p>
              ) : (
                <div className="divide-y divide-slate-800/70">
                  {board.visiblePicks.map((pick) => (
                    <div
                      key={pick.id}
                      className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            {pick.time || '—'}
                          </span>
                          <span className="text-sm font-semibold text-slate-100">
                            {pick.home} vs {pick.away}
                          </span>
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-medium text-emerald-300 border border-emerald-500/25">
                            {pick.profileIds.join(' + ')}
                          </span>
                          <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-slate-100 tabular-nums">
                            {pick.correctScore}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {pick.homeOdds.toFixed(2)} / {pick.drawOdds.toFixed(2)} / {pick.awayOdds.toFixed(2)} · L{pick.goalLine.toFixed(1)} · O {pick.overOdds !== null ? pick.overOdds.toFixed(2) : '—'} / U {pick.underOdds !== null ? pick.underOdds.toFixed(2) : '—'}
                        </p>
                      </div>

                      {/* Outcome Toggle Buttons */}
                      <div className="inline-flex shrink-0 self-start rounded-lg border border-slate-700/80 bg-[#0d1219] p-0.5 sm:self-center">
                        <button
                          type="button"
                          onClick={() => onSetPickStatus(board.id, pick.id, 'Won')}
                          className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            pick.status === 'Won'
                              ? 'bg-emerald-500 text-slate-950 font-semibold'
                              : 'text-slate-400 hover:text-emerald-300'
                          }`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Won
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetPickStatus(board.id, pick.id, 'Lost')}
                          className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            pick.status === 'Lost'
                              ? 'bg-rose-500 text-white font-semibold'
                              : 'text-slate-400 hover:text-rose-300'
                          }`}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Lost
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetPickStatus(board.id, pick.id, 'Pending')}
                          className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                            pick.status === 'Pending'
                              ? 'bg-amber-500/25 text-amber-300 font-semibold'
                              : 'text-slate-400 hover:text-amber-300'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" />
                          Pending
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
