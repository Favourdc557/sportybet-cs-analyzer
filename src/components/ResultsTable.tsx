import { useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  XCircle,
} from 'lucide-react';
import { PROFILES, formatRange } from '../config/profiles';
import { summarizeEvaluations } from '../utils/matcher';
import type { MatchEvaluation } from '../types/match';

interface ResultsTableProps {
  evaluations: MatchEvaluation[];
  onSaveBoard: () => void;
  justSaved: boolean;
}

function fmtOdd(val: number | null): string {
  return val === null ? '—' : val.toFixed(2);
}

function fmtLine(val: number | null): string {
  return val === null ? '—' : val.toFixed(1);
}

export function ResultsTable({ evaluations, onSaveBoard, justSaved }: ResultsTableProps) {
  const [hitsOnly, setHitsOnly] = useState(false);
  const [legendOpen, setLegendOpen] = useState(false);

  const summary = summarizeEvaluations(evaluations);
  const visible = hitsOnly
    ? evaluations.filter((ev) => ev.verdict === 'MATCH')
    : evaluations;

  return (
    <section className="space-y-4">
      {/* Summary Counters */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-[#111720] px-3.5 py-3">
          <p className="text-[11px] font-medium text-slate-400">Matches Scanned</p>
          <p className="mt-0.5 text-2xl font-semibold tracking-tight text-slate-100 tabular-nums">
            {summary.total}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] px-3.5 py-3">
          <p className="text-[11px] font-medium text-emerald-300/90">Exact Hits Found</p>
          <p className="mt-0.5 text-2xl font-semibold tracking-tight text-emerald-400 tabular-nums">
            {summary.hits}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111720] px-3.5 py-3">
          <p className="text-[11px] font-medium text-slate-400">NO GAME</p>
          <p className="mt-0.5 text-2xl font-semibold tracking-tight text-slate-300 tabular-nums">
            {summary.noGame}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111720] px-3.5 py-3">
          <p className="text-[11px] font-medium text-slate-400">Skipped / Ambig.</p>
          <p className="mt-0.5 text-2xl font-semibold tracking-tight text-amber-400 tabular-nums">
            {summary.skipped + summary.ambiguous}
          </p>
        </div>
      </div>

      {/* NO EXACT MATCH Banner */}
      {summary.total > 0 && summary.hits === 0 && (
        <div
          id="no-exact-match-banner"
          className="flex items-center gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3.5"
        >
          <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <p className="text-sm font-semibold tracking-wide text-rose-200">
              NO EXACT MATCH
            </p>
            <p className="text-xs text-rose-300/80">
              Zero rows fell inside all exact thresholds of P1–P{PROFILES.length}. Near-misses are strictly rejected.
            </p>
          </div>
        </div>
      )}

      {/* Results Card */}
      <div className="rounded-xl border border-slate-800 bg-[#111720] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-100">Exact Score Results</h2>
            {summary.hits > 0 && (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300 border border-emerald-500/30 tabular-nums">
                {summary.hits} pick{summary.hits > 1 ? 's' : ''}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {summary.total > 0 && (
              <button
                id="toggle-hits-only-btn"
                type="button"
                onClick={() => setHitsOnly((v) => !v)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  hitsOnly
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-800/60 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {hitsOnly ? 'Showing Hits Only' : 'Filter Hits Only'}
              </button>
            )}
            {summary.total > 0 && (
              <button
                id="save-board-btn"
                type="button"
                onClick={onSaveBoard}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  justSaved
                    ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/40'
                    : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                }`}
              >
                {justSaved ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Saved to History
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3.5 w-3.5" />
                    Save Board
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-medium text-slate-300">
              {summary.total === 0
                ? 'No matches analyzed yet'
                : 'No exact profile matches on this board'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {summary.total === 0
                ? 'Upload a screenshot, paste CSV rows, enter manually, or click "Load Sample Board".'
                : 'Toggle "Showing Hits Only" off to inspect all rejected rows.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Results Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[760px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0d131a] text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pl-4 pr-2 w-20">Time</th>
                    <th className="py-2.5 px-2">Match</th>
                    <th className="py-2.5 px-2 text-center">Odds (1 / X / 2)</th>
                    <th className="py-2.5 px-2 text-center w-16">Line</th>
                    <th className="py-2.5 px-2 text-center">Over / Under</th>
                    <th className="py-2.5 px-2">Profile Hit</th>
                    <th className="py-2.5 pl-2 pr-4 text-right">Correct Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {visible.map((ev) => {
                    const isMatch = ev.verdict === 'MATCH';
                    const isAmbig = ev.verdict === 'AMBIGUOUS';
                    const isSkipped = ev.verdict === 'SKIPPED';
                    return (
                      <tr
                        key={ev.row.id}
                        className={
                          isMatch
                            ? 'bg-emerald-500/[0.06] hover:bg-emerald-500/[0.10] transition-colors'
                            : 'hover:bg-slate-800/25 transition-colors'
                        }
                      >
                        <td className="py-2.5 pl-4 pr-2 font-mono text-xs text-slate-400 tabular-nums">
                          {ev.row.time || '—'}
                        </td>
                        <td className="py-2.5 px-2">
                          <span className={`text-xs font-semibold ${isMatch ? 'text-slate-100' : 'text-slate-300'}`}>
                            {ev.row.home || '?'} <span className="font-normal text-slate-500">vs</span> {ev.row.away || '?'}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-xs tabular-nums text-slate-200">
                          {fmtOdd(ev.row.homeOdds)} <span className="text-slate-600">/</span>{' '}
                          {fmtOdd(ev.row.drawOdds)} <span className="text-slate-600">/</span>{' '}
                          {fmtOdd(ev.row.awayOdds)}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-xs tabular-nums text-slate-300">
                          {fmtLine(ev.row.goalLine)}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-xs tabular-nums text-slate-300">
                          O {fmtOdd(ev.row.overOdds)} <span className="text-slate-600">·</span> U {fmtOdd(ev.row.underOdds)}
                        </td>
                        <td className="py-2.5 px-2">
                          {isMatch && (
                            <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300 border border-emerald-500/30">
                              <CheckCircle2 className="h-3 w-3" />
                              {ev.matchedProfiles.map((p) => p.id).join(' + ')}
                            </span>
                          )}
                          {ev.verdict === 'NO_GAME' && (
                            <span className="text-xs text-slate-500">—</span>
                          )}
                          {isAmbig && (
                            <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-300 border border-amber-500/30">
                              <AlertTriangle className="h-3 w-3" />
                              {ev.matchedProfiles.map((p) => p.id).join(' / ')}
                            </span>
                          )}
                          {isSkipped && (
                            <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[11px] text-amber-300/90 border border-slate-700" title={ev.reason}>
                              {ev.reason}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pl-2 pr-4 text-right">
                          {isMatch ? (
                            <span className="inline-flex items-center rounded-md bg-emerald-500 px-2.5 py-1 font-mono text-sm font-bold text-slate-950 tabular-nums">
                              {ev.correctScore}
                            </span>
                          ) : isAmbig ? (
                            <span className="text-xs font-semibold text-amber-400">
                              AMBIGUOUS — skip
                            </span>
                          ) : isSkipped ? (
                            <span className="text-xs font-medium text-slate-500">SKIPPED</span>
                          ) : (
                            <span className="text-xs font-medium text-slate-500">NO GAME</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Results Cards */}
            <div className="divide-y divide-slate-800/80 md:hidden">
              {visible.map((ev) => {
                const isMatch = ev.verdict === 'MATCH';
                const isAmbig = ev.verdict === 'AMBIGUOUS';
                const isSkipped = ev.verdict === 'SKIPPED';
                return (
                  <div
                    key={ev.row.id}
                    className={`p-3.5 space-y-2 ${isMatch ? 'bg-emerald-500/[0.07]' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            {ev.row.time || '—'}
                          </span>
                          <span className="truncate text-sm font-semibold text-slate-100">
                            {ev.row.home || '?'} vs {ev.row.away || '?'}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                          {fmtOdd(ev.row.homeOdds)} / {fmtOdd(ev.row.drawOdds)} / {fmtOdd(ev.row.awayOdds)} · L{fmtLine(ev.row.goalLine)} · O {fmtOdd(ev.row.overOdds)} / U {fmtOdd(ev.row.underOdds)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        {isMatch ? (
                          <span className="inline-flex rounded-md bg-emerald-500 px-2.5 py-1 font-mono text-sm font-bold text-slate-950 tabular-nums">
                            {ev.correctScore}
                          </span>
                        ) : isAmbig ? (
                          <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 border border-amber-500/30">
                            AMBIGUOUS
                          </span>
                        ) : isSkipped ? (
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-400">
                            SKIPPED
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-slate-500">NO GAME</span>
                        )}
                      </div>
                    </div>
                    {(isMatch || isAmbig || isSkipped) && (
                      <p className={`text-[11px] ${isMatch ? 'text-emerald-300' : 'text-amber-300/90'}`}>
                        {ev.reason}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Collapsible Legend */}
      <div className="rounded-xl border border-slate-800 bg-[#111720] overflow-hidden">
        <button
          id="toggle-profile-legend"
          type="button"
          onClick={() => setLegendOpen((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-200 hover:bg-slate-800/30 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4 text-emerald-400" />
            How each profile works (Exact thresholds — zero tolerance)
          </span>
          {legendOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {legendOpen && (
          <div className="border-t border-slate-800 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0d131a] text-[10px] font-medium uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  <th className="py-2 pl-4 pr-2">Profile</th>
                  <th className="py-2 px-2 text-center">Pick</th>
                  <th className="py-2 px-2 text-center">Home (1)</th>
                  <th className="py-2 px-2 text-center">Draw (X)</th>
                  <th className="py-2 px-2 text-center">Away (2)</th>
                  <th className="py-2 px-2 text-center">Line</th>
                  <th className="py-2 px-2 text-center">Over</th>
                  <th className="py-2 pl-2 pr-4 text-center">Under</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {PROFILES.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-800/20">
                    <td className="py-2 pl-4 pr-2">
                      <p className="font-medium text-slate-200">{p.name}</p>
                      <p className="text-[11px] text-slate-500">{p.description}</p>
                    </td>
                    <td className="py-2 px-2 text-center">
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono font-bold text-emerald-300 border border-emerald-500/25">
                        {p.correctScore}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-300">
                      {formatRange(p.homeRange)}
                    </td>
                    <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-300">
                      {formatRange(p.drawRange)}
                    </td>
                    <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-300">
                      {formatRange(p.awayRange)}
                    </td>
                    <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-200">
                      {p.goalLine.toFixed(1)}
                    </td>
                    <td className="py-2 px-2 text-center font-mono tabular-nums text-slate-300">
                      {formatRange(p.overRange)}
                    </td>
                    <td className="py-2 pl-2 pr-4 text-center font-mono tabular-nums text-slate-300">
                      {formatRange(p.underRange)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
