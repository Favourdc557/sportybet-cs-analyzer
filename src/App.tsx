import { useEffect, useMemo, useState } from 'react';
import { Camera, FlaskConical, Keyboard } from 'lucide-react';
import { Header, MobileBottomNav } from './components/Header';
import type { ActiveTab } from './components/Header';
import { OcrUploader } from './components/OcrUploader';
import { ManualEntryForm } from './components/ManualEntryForm';
import { StagedRowsEditor } from './components/StagedRowsEditor';
import { ResultsTable } from './components/ResultsTable';
import { HistoryView } from './components/HistoryView';
import { StatsAndProfilesView } from './components/StatsAndProfilesView';
import { evaluateBoard, summarizeEvaluations } from './utils/matcher';
import { deduplicateRows } from './utils/ocrParser';
import { createSampleBoard } from './utils/sampleData';
import {
  deleteBoard,
  loadHistory,
  loadSelectedLeague,
  saveHistory,
  saveSelectedLeague,
  updatePickStatus,
} from './utils/storage';
import type { HistoryBoard, HistoryPick, LeagueName, MatchRow, PickStatus } from './types/match';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('analyze');
  const [inputMode, setInputMode] = useState<'ocr' | 'manual'>('ocr');
  const [selectedLeague, setSelectedLeague] = useState<LeagueName>(() => loadSelectedLeague());
  const [rows, setRows] = useState<MatchRow[]>([]);
  const [history, setHistory] = useState<HistoryBoard[]>(() => loadHistory());
  const [justSaved, setJustSaved] = useState(false);

  // PWA install & connectivity state
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(() => !navigator.onLine);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveSelectedLeague(selectedLeague);
  }, [selectedLeague]);

  const evaluations = useMemo(() => evaluateBoard(rows), [rows]);

  function handleExtractedRows(nextRows: MatchRow[], mode: 'replace' | 'append', dedupe = false) {
    setRows((prev) => {
      const combined = mode === 'replace' ? nextRows : [...prev, ...nextRows];
      return dedupe ? deduplicateRows(combined).unique : combined;
    });
    setJustSaved(false);
  }

  function handleAddRow(row: MatchRow) {
    setRows((prev) => [...prev, row]);
    setJustSaved(false);
  }

  function handleUpdateRow(id: string, patch: Partial<MatchRow>) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setJustSaved(false);
  }

  function handleDeleteRow(id: string) {
    setRows((prev) => prev.filter((r) => r.id !== id));
    setJustSaved(false);
  }

  function handleAddBlankRow() {
    setRows((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: '',
        home: '',
        away: '',
        homeOdds: null,
        drawOdds: null,
        awayOdds: null,
        goalLine: 2.5,
        overOdds: null,
        underOdds: null,
        source: 'manual',
      },
    ]);
    setJustSaved(false);
  }

  function handleLoadSampleBoard() {
    setSelectedLeague('England Virtual');
    setRows(createSampleBoard());
    setJustSaved(false);
  }

  function handleSaveBoard() {
    if (evaluations.length === 0) return;
    const summary = summarizeEvaluations(evaluations);
    const picks: HistoryPick[] = evaluations
      .filter((ev) => ev.verdict === 'MATCH' && ev.correctScore !== null)
      .map((ev) => ({
        id: `pick-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        time: ev.row.time,
        home: ev.row.home,
        away: ev.row.away,
        homeOdds: ev.row.homeOdds ?? 0,
        drawOdds: ev.row.drawOdds ?? 0,
        awayOdds: ev.row.awayOdds ?? 0,
        goalLine: ev.row.goalLine ?? 0,
        overOdds: ev.row.overOdds,
        underOdds: ev.row.underOdds,
        profileIds: ev.matchedProfiles.map((p) => p.id),
        primaryProfileId: ev.matchedProfiles[0]?.id ?? '',
        correctScore: ev.correctScore as string,
        status: 'Pending',
      }));

    const board: HistoryBoard = {
      id: `board-${Date.now()}`,
      createdAt: new Date().toISOString(),
      league: selectedLeague,
      totalScanned: summary.total,
      exactHitsCount: summary.hits,
      skippedCount: summary.skipped,
      ambiguousCount: summary.ambiguous,
      picks,
    };

    setHistory((prev) => [board, ...prev]);
    setJustSaved(true);
  }

  function handleSetPickStatus(boardId: string, pickId: string, status: PickStatus) {
    setHistory((prev) => updatePickStatus(prev, boardId, pickId, status));
  }

  function handleDeleteBoard(boardId: string) {
    setHistory((prev) => deleteBoard(prev, boardId));
  }

  async function handleInstallClick() {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallEvent(null);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#0a0e13] text-slate-100">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        selectedLeague={selectedLeague}
        onLeagueChange={setSelectedLeague}
        historyCount={history.length}
        canInstall={installEvent !== null}
        isOffline={isOffline}
        onInstallClick={() => void handleInstallClick()}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 md:pb-8 space-y-5">
        {activeTab === 'analyze' && (
          <>
            {/* Input Card */}
            <section className="rounded-xl border border-slate-800 bg-[#111720] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-lg border border-slate-800 bg-[#0c1118] p-1">
                  <button
                    id="input-tab-ocr"
                    type="button"
                    onClick={() => setInputMode('ocr')}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      inputMode === 'ocr'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Screenshot OCR
                  </button>
                  <button
                    id="input-tab-manual"
                    type="button"
                    onClick={() => setInputMode('manual')}
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      inputMode === 'manual'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                    Manual / CSV
                  </button>
                </div>

                <button
                  id="load-sample-board-btn"
                  type="button"
                  onClick={handleLoadSampleBoard}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-emerald-500/40 hover:text-emerald-300 cursor-pointer"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-emerald-400" />
                  Load Sample Board
                </button>
              </div>

              {inputMode === 'ocr' ? (
                <OcrUploader onExtractedRows={handleExtractedRows} />
              ) : (
                <ManualEntryForm
                  onAddRow={handleAddRow}
                  onBulkAdd={handleExtractedRows}
                />
              )}
            </section>

            {/* Editable Staging Table */}
            <StagedRowsEditor
              rows={rows}
              onUpdateRow={handleUpdateRow}
              onDeleteRow={handleDeleteRow}
              onAddBlankRow={handleAddBlankRow}
              onClearAll={() => {
                setRows([]);
                setJustSaved(false);
              }}
            />

            {/* Results Table & Legend */}
            <ResultsTable
              evaluations={evaluations}
              onSaveBoard={handleSaveBoard}
              justSaved={justSaved}
            />
          </>
        )}

        {activeTab === 'history' && (
          <HistoryView
            boards={history}
            onSetPickStatus={handleSetPickStatus}
            onDeleteBoard={handleDeleteBoard}
            onClearAll={() => setHistory([])}
          />
        )}

        {activeTab === 'stats' && <StatsAndProfilesView boards={history} />}
      </main>

      {/* Footer Disclaimer */}
      <footer className="border-t border-slate-800/80 bg-[#0c1118] px-4 py-4 pb-20 md:pb-4 text-center">
        <p className="mx-auto max-w-2xl text-[11px] leading-relaxed text-slate-500">
          For research/analytics only. Virtual football is RNG-based; no tool can guarantee outcomes.
          All odds filtering runs locally in your browser with zero external prediction APIs.
        </p>
      </footer>

      <MobileBottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        historyCount={history.length}
      />
    </div>
  );
}

export default App;
