import {
  Activity,
  BarChart3,
  BrainCircuit,
  ClipboardCheck,
  Radio,
  ShieldAlert,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { FilterMode, SimulationMode } from '../types';

interface HeaderBarProps {
  connected: boolean;
  activeTab: 'MONITOR' | 'ANALYTICS';
  onTabChange: (tab: 'MONITOR' | 'ANALYTICS') => void;
  filterMode: FilterMode;
  onFilterModeChange: (mode: FilterMode) => void;
  simMode: SimulationMode;
  onSimModeChange: (mode: SimulationMode) => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenSurvey: () => void;
  criticalCount: number;
  warningCount: number;
}

export function HeaderBar({
  connected,
  activeTab,
  onTabChange,
  filterMode,
  onFilterModeChange,
  simMode,
  onSimModeChange,
  muted,
  onToggleMute,
  onOpenSurvey,
  criticalCount,
  warningCount,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0B1120]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-3 px-4 py-3">
        {/* Brand + Live Status */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 ring-1 ring-cyan-400/40">
            <Activity className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                SmartAlert <span className="text-cyan-400">ICU</span>
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  connected
                    ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    connected ? 'animate-pulse bg-emerald-400' : 'bg-rose-400'
                  }`}
                />
                {connected ? 'LIVE TELEMETRY' : 'RECONNECTING'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              12-Bed Intelligent Alarm Triage &amp; Workload Evaluation Station
            </p>
          </div>
        </div>

        {/* Center Controls: Filter Mode + Simulation Mode */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Smart Filter Toggle */}
          <div className="flex items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-1">
            <button
              type="button"
              onClick={() => onFilterModeChange('RAW_MONITOR')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                filterMode === 'RAW_MONITOR'
                  ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              Raw Monitor Mode
            </button>
            <button
              type="button"
              onClick={() => onFilterModeChange('SMART_AI')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                filterMode === 'SMART_AI'
                  ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BrainCircuit className="h-3.5 w-3.5" />
              SmartAlert AI Mode
            </button>
          </div>

          {/* Simulation Controls */}
          <div className="flex items-center rounded-lg border border-slate-700/80 bg-slate-900/90 p-1">
            <span className="px-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Sim:
            </span>
            {(
              [
                { id: 'NORMAL', label: 'Normal Load' },
                { id: 'ARTIFACT_STORM', label: 'Artifact Storm' },
                { id: 'CODE_BLUE', label: 'Code Blue' },
              ] as const
            ).map((item) => {
              const active = simMode === item.id;
              const activeClass =
                item.id === 'CODE_BLUE'
                  ? 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-500/50'
                  : item.id === 'ARTIFACT_STORM'
                  ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-500/50'
                  : 'bg-slate-700 text-white';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSimModeChange(item.id)}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                    active ? activeClass : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.id === 'CODE_BLUE' && <Zap className="h-3 w-3" />}
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Actions: Tier Counts, Survey, Audio, Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-xs font-semibold 2xl:flex">
            <span className="inline-flex items-center gap-1 text-rose-400">
              <ShieldAlert className="h-3.5 w-3.5" /> {criticalCount} CRIT
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-amber-400">{warningCount} WARN</span>
          </div>

          <button
            type="button"
            onClick={onOpenSurvey}
            className="flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            Workload &amp; Fatigue Survey
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Unmute Clinical Audio' : 'Mute Clinical Audio'}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              muted
                ? 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
            }`}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {muted ? 'Muted' : 'Audio On'}
          </button>

          <div className="flex items-center rounded-lg border border-slate-700/80 bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => onTabChange('MONITOR')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'MONITOR'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              ICU Grid &amp; Feed
            </button>
            <button
              type="button"
              onClick={() => onTabChange('ANALYTICS')}
              className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'ANALYTICS'
                  ? 'bg-cyan-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Evaluation Analytics
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
