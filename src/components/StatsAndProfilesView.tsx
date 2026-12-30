import { PROFILES, formatRange } from '../config/profiles';
import type { HistoryBoard } from '../types/match';

interface StatsAndProfilesViewProps {
  boards: HistoryBoard[];
}

export function StatsAndProfilesView({ boards }: StatsAndProfilesViewProps) {
  const totalScanned = boards.reduce((sum, b) => sum + b.totalScanned, 0);
  const allPicks = boards.flatMap((b) => b.picks);
  const totalPicks = allPicks.length;
  const wins = allPicks.filter((p) => p.status === 'Won').length;
  const losses = allPicks.filter((p) => p.status === 'Lost').length;
  const pending = allPicks.filter((p) => p.status === 'Pending').length;
  const settled = wins + losses;
  const overallWinPct = settled > 0 ? (wins / settled) * 100 : null;
  const hitRatePct = totalScanned > 0 ? (totalPicks / totalScanned) * 100 : null;

  const profileStats = PROFILES.map((profile) => {
    const picks = allPicks.filter((p) => p.profileIds.includes(profile.id));
    const pWins = picks.filter((p) => p.status === 'Won').length;
    const pLosses = picks.filter((p) => p.status === 'Lost').length;
    const pPending = picks.filter((p) => p.status === 'Pending').length;
    const pSettled = pWins + pLosses;
    const winPct = pSettled > 0 ? (pWins / pSettled) * 100 : null;
    const pHitRate = totalScanned > 0 ? (picks.length / totalScanned) * 100 : null;
    return {
      profile,
      total: picks.length,
      wins: pWins,
      losses: pLosses,
      pending: pPending,
      winPct,
      hitRate: pHitRate,
    };
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-100">Running Performance Stats</h2>
        <p className="text-xs text-slate-400">
          Calculated live from all saved boards in localStorage ({boards.length} board{boards.length === 1 ? '' : 's'}).
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-800 bg-[#111720] p-3.5">
          <p className="text-[11px] text-slate-400">Scanned</p>
          <p className="mt-1 text-xl font-semibold text-slate-100 tabular-nums">{totalScanned}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111720] p-3.5">
          <p className="text-[11px] text-slate-400">Hit Rate</p>
          <p className="mt-1 text-xl font-semibold text-emerald-400 tabular-nums">
            {hitRatePct === null ? '—' : `${hitRatePct.toFixed(1)}%`}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111720] p-3.5">
          <p className="text-[11px] text-slate-400">Total Picks</p>
          <p className="mt-1 text-xl font-semibold text-slate-100 tabular-nums">{totalPicks}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111720] p-3.5">
          <p className="text-[11px] text-emerald-300/90">Wins</p>
          <p className="mt-1 text-xl font-semibold text-emerald-400 tabular-nums">{wins}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111720] p-3.5">
          <p className="text-[11px] text-rose-300/90">Losses</p>
          <p className="mt-1 text-xl font-semibold text-rose-400 tabular-nums">{losses}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111720] p-3.5">
          <p className="text-[11px] text-slate-400">Settled Win %</p>
          <p className="mt-1 text-xl font-semibold text-slate-100 tabular-nums">
            {overallWinPct === null ? '—' : `${overallWinPct.toFixed(1)}%`}
          </p>
          {pending > 0 && (
            <p className="text-[10px] text-amber-400 tabular-nums">{pending} pending</p>
          )}
        </div>
      </div>

      {/* Per-Profile Stats Table */}
      <section className="rounded-xl border border-slate-800 bg-[#111720] overflow-hidden">
        <div className="border-b border-slate-800 px-4 py-3">
          <h3 className="text-sm font-semibold text-slate-100">Performance by Profile</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0d131a] text-[10px] font-medium uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pl-4 pr-2">Profile</th>
                <th className="py-2.5 px-2 text-center">Score</th>
                <th className="py-2.5 px-2 text-center">Picks</th>
                <th className="py-2.5 px-2 text-center">Hit Rate</th>
                <th className="py-2.5 px-2 text-center">Won</th>
                <th className="py-2.5 px-2 text-center">Lost</th>
                <th className="py-2.5 px-2 text-center">Pending</th>
                <th className="py-2.5 pl-2 pr-4 text-right">Win %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {profileStats.map((s) => (
                <tr key={s.profile.id} className="hover:bg-slate-800/20">
                  <td className="py-2.5 pl-4 pr-2 font-medium text-slate-200">
                    {s.profile.name}
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono font-bold text-emerald-300 border border-emerald-500/25">
                      {s.profile.correctScore}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-200">
                    {s.total}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-slate-400">
                    {s.hitRate === null ? '—' : `${s.hitRate.toFixed(1)}%`}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-emerald-400">
                    {s.wins}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-rose-400">
                    {s.losses}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono tabular-nums text-amber-300">
                    {s.pending}
                  </td>
                  <td className="py-2.5 pl-2 pr-4 text-right font-mono font-semibold tabular-nums text-slate-100">
                    {s.winPct === null ? '—' : `${s.winPct.toFixed(1)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active Exact Thresholds Reference */}
      <section className="rounded-xl border border-slate-800 bg-[#111720] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Configured Exact Profiles</h3>
            <p className="text-[11px] text-slate-400">
              Loaded directly from <code className="font-mono text-emerald-300">src/config/profiles.ts</code> — edit that file to adjust ranges or add P7+.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0d131a] text-[10px] font-medium uppercase tracking-wider text-slate-400">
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
                  <td className="py-2 pl-4 pr-2 font-medium text-slate-200">{p.name}</td>
                  <td className="py-2 px-2 text-center font-mono font-bold text-emerald-300">
                    {p.correctScore}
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
      </section>
    </div>
  );
}
