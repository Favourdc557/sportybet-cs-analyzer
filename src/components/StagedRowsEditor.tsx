import { useState } from 'react';
import { Trash2, Plus, X } from 'lucide-react';
import { parseNumberToken } from '../utils/ocrParser';
import type { MatchRow } from '../types/match';

interface EditableOddCellProps {
  value: number | null;
  placeholder: string;
  invalid?: boolean;
  onChange: (val: number | null) => void;
  ariaLabel: string;
}

function EditableOddCell({ value, placeholder, invalid, onChange, ariaLabel }: EditableOddCellProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');

  const displayValue = focused ? draft : value === null ? '' : String(value);

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      value={displayValue}
      placeholder={placeholder}
      onFocus={() => {
        setDraft(value === null ? '' : String(value));
        setFocused(true);
      }}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        if (!next.trim()) {
          onChange(null);
        } else if (/^\d+(\.\d+)?$/.test(next.trim())) {
          const parsed = parseNumberToken(next);
          if (parsed !== null) onChange(parsed);
        }
      }}
      onBlur={() => {
        const parsed = parseNumberToken(draft);
        onChange(parsed);
        setFocused(false);
      }}
      className={`w-full rounded border px-1.5 py-1 text-center font-mono text-xs tabular-nums outline-none transition-colors ${
        invalid
          ? 'border-amber-500/60 bg-amber-500/10 text-amber-200 focus:border-amber-400'
          : 'border-slate-700/70 bg-[#0d1219] text-slate-100 focus:border-emerald-500/70'
      }`}
    />
  );
}

interface StagedRowsEditorProps {
  rows: MatchRow[];
  onUpdateRow: (id: string, patch: Partial<MatchRow>) => void;
  onDeleteRow: (id: string) => void;
  onAddBlankRow: () => void;
  onClearAll: () => void;
}

export function StagedRowsEditor({
  rows,
  onUpdateRow,
  onDeleteRow,
  onAddBlankRow,
  onClearAll,
}: StagedRowsEditorProps) {
  if (rows.length === 0) return null;

  return (
    <section className="rounded-xl border border-slate-800 bg-[#111720] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Verify & Edit Match Rows ({rows.length})
          </h2>
          <p className="text-[11px] text-slate-400">
            Tap any cell to fix OCR typos — results update immediately below.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            id="editor-add-blank-btn"
            type="button"
            onClick={onAddBlankRow}
            className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
          <button
            id="editor-clear-btn"
            type="button"
            onClick={onClearAll}
            className="flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-[#0d131a] text-[11px] font-medium uppercase tracking-wider text-slate-400">
              <th className="py-2 pl-4 pr-2 w-20">Time</th>
              <th className="py-2 px-2">Home</th>
              <th className="py-2 px-2">Away</th>
              <th className="py-2 px-1.5 w-20 text-center">1</th>
              <th className="py-2 px-1.5 w-20 text-center">X</th>
              <th className="py-2 px-1.5 w-20 text-center">2</th>
              <th className="py-2 px-1.5 w-20 text-center">Line</th>
              <th className="py-2 px-1.5 w-20 text-center">Over</th>
              <th className="py-2 px-1.5 w-20 text-center">Under</th>
              <th className="py-2 pl-2 pr-4 w-12 text-right"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-800/25 transition-colors">
                <td className="py-1.5 pl-4 pr-2">
                  <input
                    type="text"
                    aria-label="Time"
                    value={row.time}
                    placeholder="14:00"
                    onChange={(e) => onUpdateRow(row.id, { time: e.target.value })}
                    className="w-full rounded border border-slate-700/70 bg-[#0d1219] px-1.5 py-1 font-mono text-xs text-slate-200 outline-none focus:border-emerald-500/70"
                  />
                </td>
                <td className="py-1.5 px-2">
                  <input
                    type="text"
                    aria-label="Home team"
                    value={row.home}
                    onChange={(e) => onUpdateRow(row.id, { home: e.target.value })}
                    className={`w-full rounded border px-1.5 py-1 text-xs font-medium outline-none ${
                      !row.home.trim() || row.home === 'HOME?'
                        ? 'border-amber-500/60 bg-amber-500/10 text-amber-200'
                        : 'border-slate-700/70 bg-[#0d1219] text-slate-100 focus:border-emerald-500/70'
                    }`}
                  />
                </td>
                <td className="py-1.5 px-2">
                  <input
                    type="text"
                    aria-label="Away team"
                    value={row.away}
                    onChange={(e) => onUpdateRow(row.id, { away: e.target.value })}
                    className={`w-full rounded border px-1.5 py-1 text-xs font-medium outline-none ${
                      !row.away.trim() || row.away === 'AWAY?'
                        ? 'border-amber-500/60 bg-amber-500/10 text-amber-200'
                        : 'border-slate-700/70 bg-[#0d1219] text-slate-100 focus:border-emerald-500/70'
                    }`}
                  />
                </td>
                <td className="py-1.5 px-1.5">
                  <EditableOddCell
                    ariaLabel="Home odds"
                    value={row.homeOdds}
                    placeholder="—"
                    invalid={row.homeOdds === null}
                    onChange={(val) => onUpdateRow(row.id, { homeOdds: val })}
                  />
                </td>
                <td className="py-1.5 px-1.5">
                  <EditableOddCell
                    ariaLabel="Draw odds"
                    value={row.drawOdds}
                    placeholder="—"
                    invalid={row.drawOdds === null}
                    onChange={(val) => onUpdateRow(row.id, { drawOdds: val })}
                  />
                </td>
                <td className="py-1.5 px-1.5">
                  <EditableOddCell
                    ariaLabel="Away odds"
                    value={row.awayOdds}
                    placeholder="—"
                    invalid={row.awayOdds === null}
                    onChange={(val) => onUpdateRow(row.id, { awayOdds: val })}
                  />
                </td>
                <td className="py-1.5 px-1.5">
                  <EditableOddCell
                    ariaLabel="Goal line"
                    value={row.goalLine}
                    placeholder="2.5"
                    invalid={row.goalLine === null}
                    onChange={(val) => onUpdateRow(row.id, { goalLine: val })}
                  />
                </td>
                <td className="py-1.5 px-1.5">
                  <EditableOddCell
                    ariaLabel="Over odds"
                    value={row.overOdds}
                    placeholder="—"
                    onChange={(val) => onUpdateRow(row.id, { overOdds: val })}
                  />
                </td>
                <td className="py-1.5 px-1.5">
                  <EditableOddCell
                    ariaLabel="Under odds"
                    value={row.underOdds}
                    placeholder="—"
                    onChange={(val) => onUpdateRow(row.id, { underOdds: val })}
                  />
                </td>
                <td className="py-1.5 pl-2 pr-4 text-right">
                  <button
                    type="button"
                    onClick={() => onDeleteRow(row.id)}
                    aria-label={`Remove ${row.home} vs ${row.away}`}
                    className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Editable Cards */}
      <div className="divide-y divide-slate-800/80 md:hidden">
        {rows.map((row) => (
          <div key={row.id} className="p-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                aria-label="Time"
                value={row.time}
                placeholder="Time"
                onChange={(e) => onUpdateRow(row.id, { time: e.target.value })}
                className="w-16 shrink-0 rounded border border-slate-700/70 bg-[#0d1219] px-1.5 py-1 font-mono text-[11px] text-slate-200 outline-none focus:border-emerald-500/70"
              />
              <input
                type="text"
                aria-label="Home team"
                value={row.home}
                placeholder="Home"
                onChange={(e) => onUpdateRow(row.id, { home: e.target.value })}
                className={`min-w-0 flex-1 rounded border px-2 py-1 text-xs font-medium outline-none ${
                  !row.home.trim() || row.home === 'HOME?'
                    ? 'border-amber-500/60 bg-amber-500/10 text-amber-200'
                    : 'border-slate-700/70 bg-[#0d1219] text-slate-100'
                }`}
              />
              <span className="text-[11px] text-slate-500">v</span>
              <input
                type="text"
                aria-label="Away team"
                value={row.away}
                placeholder="Away"
                onChange={(e) => onUpdateRow(row.id, { away: e.target.value })}
                className={`min-w-0 flex-1 rounded border px-2 py-1 text-xs font-medium outline-none ${
                  !row.away.trim() || row.away === 'AWAY?'
                    ? 'border-amber-500/60 bg-amber-500/10 text-amber-200'
                    : 'border-slate-700/70 bg-[#0d1219] text-slate-100'
                }`}
              />
              <button
                type="button"
                onClick={() => onDeleteRow(row.id)}
                aria-label="Delete row"
                className="shrink-0 rounded p-1.5 text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              <div className="space-y-0.5">
                <span className="block text-center text-[10px] text-slate-500">1</span>
                <EditableOddCell
                  ariaLabel="Home odds"
                  value={row.homeOdds}
                  placeholder="—"
                  invalid={row.homeOdds === null}
                  onChange={(val) => onUpdateRow(row.id, { homeOdds: val })}
                />
              </div>
              <div className="space-y-0.5">
                <span className="block text-center text-[10px] text-slate-500">X</span>
                <EditableOddCell
                  ariaLabel="Draw odds"
                  value={row.drawOdds}
                  placeholder="—"
                  invalid={row.drawOdds === null}
                  onChange={(val) => onUpdateRow(row.id, { drawOdds: val })}
                />
              </div>
              <div className="space-y-0.5">
                <span className="block text-center text-[10px] text-slate-500">2</span>
                <EditableOddCell
                  ariaLabel="Away odds"
                  value={row.awayOdds}
                  placeholder="—"
                  invalid={row.awayOdds === null}
                  onChange={(val) => onUpdateRow(row.id, { awayOdds: val })}
                />
              </div>
              <div className="space-y-0.5">
                <span className="block text-center text-[10px] text-slate-500">Line</span>
                <EditableOddCell
                  ariaLabel="Goal line"
                  value={row.goalLine}
                  placeholder="2.5"
                  invalid={row.goalLine === null}
                  onChange={(val) => onUpdateRow(row.id, { goalLine: val })}
                />
              </div>
              <div className="space-y-0.5">
                <span className="block text-center text-[10px] text-slate-500">O</span>
                <EditableOddCell
                  ariaLabel="Over odds"
                  value={row.overOdds}
                  placeholder="—"
                  onChange={(val) => onUpdateRow(row.id, { overOdds: val })}
                />
              </div>
              <div className="space-y-0.5">
                <span className="block text-center text-[10px] text-slate-500">U</span>
                <EditableOddCell
                  ariaLabel="Under odds"
                  value={row.underOdds}
                  placeholder="—"
                  onChange={(val) => onUpdateRow(row.id, { underOdds: val })}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
