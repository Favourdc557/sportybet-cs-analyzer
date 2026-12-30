import { useState } from 'react';
import { ClipboardPaste, Plus, AlertTriangle } from 'lucide-react';
import { parseBulkCsv, parseNumberToken } from '../utils/ocrParser';
import type { MatchRow } from '../types/match';

interface ManualEntryFormProps {
  onAddRow: (row: MatchRow) => void;
  onBulkAdd: (rows: MatchRow[], mode: 'append' | 'replace') => void;
}

export function ManualEntryForm({ onAddRow, onBulkAdd }: ManualEntryFormProps) {
  const [mode, setMode] = useState<'single' | 'csv'>('single');

  // Single row state
  const [time, setTime] = useState('14:00');
  const [home, setHome] = useState('');
  const [away, setAway] = useState('');
  const [homeOdds, setHomeOdds] = useState('');
  const [drawOdds, setDrawOdds] = useState('');
  const [awayOdds, setAwayOdds] = useState('');
  const [goalLine, setGoalLine] = useState('2.5');
  const [overOdds, setOverOdds] = useState('');
  const [underOdds, setUnderOdds] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Bulk CSV state
  const [csvText, setCsvText] = useState('');
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [csvInfo, setCsvInfo] = useState<string | null>(null);

  function handleSingleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!home.trim() || !away.trim()) {
      setFormError('Enter both Home and Away team names.');
      return;
    }
    setFormError(null);

    const row: MatchRow = {
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: time.trim(),
      home: home.trim().toUpperCase(),
      away: away.trim().toUpperCase(),
      homeOdds: parseNumberToken(homeOdds),
      drawOdds: parseNumberToken(drawOdds),
      awayOdds: parseNumberToken(awayOdds),
      goalLine: parseNumberToken(goalLine),
      overOdds: parseNumberToken(overOdds),
      underOdds: parseNumberToken(underOdds),
      source: 'manual',
    };

    onAddRow(row);
    setHome('');
    setAway('');
    setHomeOdds('');
    setDrawOdds('');
    setAwayOdds('');
    setOverOdds('');
    setUnderOdds('');
  }

  function handleBulkParse(insertMode: 'append' | 'replace') {
    setCsvErrors([]);
    setCsvInfo(null);
    if (!csvText.trim()) {
      setCsvErrors(['Paste one or more CSV/TSV rows first.']);
      return;
    }
    const { rows, errors } = parseBulkCsv(csvText);
    setCsvErrors(errors);
    if (rows.length > 0) {
      onBulkAdd(rows, insertMode);
      setCsvInfo(`Added ${rows.length} row${rows.length > 1 ? 's' : ''} to the board.`);
      setCsvText('');
    }
  }

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-lg border border-slate-800 bg-[#0d131a] p-1">
        <button
          id="manual-mode-single"
          type="button"
          onClick={() => setMode('single')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            mode === 'single' ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Single Row Form
        </button>
        <button
          id="manual-mode-csv"
          type="button"
          onClick={() => setMode('csv')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            mode === 'csv' ? 'bg-slate-800 text-slate-100' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Bulk Paste CSV
        </button>
      </div>

      {mode === 'single' ? (
        <form onSubmit={handleSingleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-9">
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-400">Time</span>
              <input
                id="input-time"
                type="text"
                placeholder="14:00"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0e141c] px-2.5 py-2 text-xs font-mono text-slate-100 outline-none focus:border-emerald-500/70"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-400">Home *</span>
              <input
                id="input-home"
                type="text"
                placeholder="FCA"
                value={home}
                onChange={(e) => setHome(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0e141c] px-2.5 py-2 text-xs uppercase text-slate-100 outline-none focus:border-emerald-500/70"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-400">Away *</span>
              <input
                id="input-away"
                type="text"
                placeholder="SGE"
                value={away}
                onChange={(e) => setAway(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0e141c] px-2.5 py-2 text-xs uppercase text-slate-100 outline-none focus:border-emerald-500/70"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-400">1 (Home)</span>
              <input
                id="input-1"
                type="text"
                inputMode="decimal"
                placeholder="2.25"
                value={homeOdds}
                onChange={(e) => setHomeOdds(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0e141c] px-2.5 py-2 text-xs font-mono tabular-nums text-slate-100 outline-none focus:border-emerald-500/70"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-400">X (Draw)</span>
              <input
                id="input-x"
                type="text"
                inputMode="decimal"
                placeholder="3.66"
                value={drawOdds}
                onChange={(e) => setDrawOdds(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0e141c] px-2.5 py-2 text-xs font-mono tabular-nums text-slate-100 outline-none focus:border-emerald-500/70"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-400">2 (Away)</span>
              <input
                id="input-2"
                type="text"
                inputMode="decimal"
                placeholder="3.19"
                value={awayOdds}
                onChange={(e) => setAwayOdds(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0e141c] px-2.5 py-2 text-xs font-mono tabular-nums text-slate-100 outline-none focus:border-emerald-500/70"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-400">Line</span>
              <input
                id="input-line"
                type="text"
                inputMode="decimal"
                placeholder="2.5"
                value={goalLine}
                onChange={(e) => setGoalLine(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0e141c] px-2.5 py-2 text-xs font-mono tabular-nums text-slate-100 outline-none focus:border-emerald-500/70"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-400">Over</span>
              <input
                id="input-over"
                type="text"
                inputMode="decimal"
                placeholder="2.02"
                value={overOdds}
                onChange={(e) => setOverOdds(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0e141c] px-2.5 py-2 text-xs font-mono tabular-nums text-slate-100 outline-none focus:border-emerald-500/70"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-slate-400">Under</span>
              <input
                id="input-under"
                type="text"
                inputMode="decimal"
                placeholder="1.80"
                value={underOdds}
                onChange={(e) => setUnderOdds(e.target.value)}
                className="w-full rounded-lg border border-slate-700/80 bg-[#0e141c] px-2.5 py-2 text-xs font-mono tabular-nums text-slate-100 outline-none focus:border-emerald-500/70"
              />
            </label>
          </div>

          {formError && (
            <p className="text-xs text-rose-400">{formError}</p>
          )}

          <div className="flex justify-end">
            <button
              id="add-row-btn"
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Row
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="csv-paste-area" className="text-xs font-medium text-slate-300">
              Format: <span className="font-mono text-slate-400">Time, Home, Away, 1, X, 2, Line, Over, Under</span>
            </label>
            <textarea
              id="csv-paste-area"
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`14:00,FCA,SGE,2.25,3.66,3.19,2.5,2.02,1.80\n14:00,SVW,MAI,2.42,3.54,2.99,2.5,2.13,1.71\n14:00,TSG,SCF,2.88,3.67,2.44,2.5,1.98,1.84`}
              className="w-full rounded-lg border border-slate-700/80 bg-[#0e141c] p-3 font-mono text-xs leading-relaxed text-slate-100 outline-none focus:border-emerald-500/70"
            />
            <p className="text-[11px] text-slate-500">
              Supports comma, tab (Excel/Sheets), semicolon, pipe, or space-separated lines. Header row is skipped automatically.
            </p>
          </div>

          {csvErrors.map((err, i) => (
            <div
              key={i}
              className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
              <span>{err}</span>
            </div>
          ))}
          {csvInfo && <p className="text-xs text-emerald-400">{csvInfo}</p>}

          <div className="flex flex-wrap justify-end gap-2">
            <button
              id="csv-replace-btn"
              type="button"
              onClick={() => handleBulkParse('replace')}
              className="rounded-lg border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Replace Board
            </button>
            <button
              id="csv-append-btn"
              type="button"
              onClick={() => handleBulkParse('append')}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              Parse & Append Rows
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
