import { CheckCircle2, Download, History, BarChart3, ScanSearch } from 'lucide-react';
import { LEAGUES } from '../types/match';
import type { LeagueName } from '../types/match';

export type ActiveTab = 'analyze' | 'history' | 'stats';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  selectedLeague: LeagueName;
  onLeagueChange: (league: LeagueName) => void;
  historyCount: number;
  canInstall: boolean;
  isOffline: boolean;
  onInstallClick: () => void;
}

export function Header({
  activeTab,
  onTabChange,
  selectedLeague,
  onLeagueChange,
  historyCount,
  canInstall,
  isOffline,
  onInstallClick,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0d1219]/95 backdrop-blur-md safe-top">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold tracking-tight text-slate-100 sm:text-base">
                vFootball CS Analyzer
              </h1>
              {isOffline && (
                <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 border border-amber-500/30">
                  Offline
                </span>
              )}
            </div>
            <p className="truncate text-[11px] text-slate-400">
              SportyBet exact profile filter
            </p>
          </div>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center rounded-lg bg-slate-900/90 p-1 border border-slate-800" aria-label="Main navigation">
          <button
            id="nav-analyze-desktop"
            type="button"
            onClick={() => onTabChange('analyze')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'analyze'
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ScanSearch className="h-3.5 w-3.5" />
            Analyze
          </button>
          <button
            id="nav-history-desktop"
            type="button"
            onClick={() => onTabChange('history')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            History
            {historyCount > 0 && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] tabular-nums text-slate-300">
                {historyCount}
              </span>
            )}
          </button>
          <button
            id="nav-stats-desktop"
            type="button"
            onClick={() => onTabChange('stats')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'stats'
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Stats & Profiles
          </button>
        </nav>

        {/* Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="league-select" className="sr-only">
            Virtual League
          </label>
          <select
            id="league-select"
            value={selectedLeague}
            onChange={(e) => onLeagueChange(e.target.value as LeagueName)}
            className="h-8 rounded-lg border border-slate-700/80 bg-[#141b24] px-2.5 text-xs font-medium text-slate-200 outline-none focus:border-emerald-500/60"
          >
            {LEAGUES.map((league) => (
              <option key={league} value={league}>
                {league.replace(' Virtual', '')} Virtual
              </option>
            ))}
          </select>

          {canInstall && (
            <button
              id="pwa-install-btn"
              type="button"
              onClick={onInstallClick}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/25 cursor-pointer"
              title="Install app to home screen"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  historyCount: number;
}

export function MobileBottomNav({ activeTab, onTabChange, historyCount }: MobileBottomNavProps) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800/90 bg-[#0d1219]/95 backdrop-blur-md md:hidden safe-bottom"
      aria-label="Mobile navigation"
    >
      <div className="grid grid-cols-3">
        <button
          id="nav-analyze-mobile"
          type="button"
          onClick={() => onTabChange('analyze')}
          className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
            activeTab === 'analyze' ? 'text-emerald-400' : 'text-slate-400'
          }`}
        >
          <ScanSearch className="h-4.5 w-4.5" />
          Analyze
        </button>
        <button
          id="nav-history-mobile"
          type="button"
          onClick={() => onTabChange('history')}
          className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
            activeTab === 'history' ? 'text-emerald-400' : 'text-slate-400'
          }`}
        >
          <div className="relative">
            <History className="h-4.5 w-4.5" />
            {historyCount > 0 && (
              <span className="absolute -right-2.5 -top-1 rounded-full bg-emerald-500 px-1 text-[9px] font-bold leading-tight text-slate-950 tabular-nums">
                {historyCount > 99 ? '99+' : historyCount}
              </span>
            )}
          </div>
          History
        </button>
        <button
          id="nav-stats-mobile"
          type="button"
          onClick={() => onTabChange('stats')}
          className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
            activeTab === 'stats' ? 'text-emerald-400' : 'text-slate-400'
          }`}
        >
          <CheckCircle2 className="h-4.5 w-4.5" />
          Stats & Rules
        </button>
      </div>
    </nav>
  );
}
