import { useState } from 'react';
import {
  AlertTriangle,
  BellOff,
  CheckCircle2,
  Clock,
  Filter,
  GitMerge,
  Info,
  PhoneForwarded,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { AlarmEvent, AlarmTier, FilterMode } from '../types';

interface AlarmFeedProps {
  alarms: AlarmEvent[];
  filterMode: FilterMode;
  selectedBedId: string | null;
  onAcknowledge: (id: string) => Promise<void>;
  onSnooze: (id: string, minutes: 2 | 5, reason: string) => Promise<void>;
  onEscalate: (id: string) => Promise<void>;
  onResolve: (id: string) => Promise<void>;
}

const SNOOZE_REASONS = [
  'Bedside Suctioning / Care',
  'Sensor Repositioning',
  'Intensivist Aware — Titrating Meds',
  'Transient Motion Verified',
];

const TIER_ORDER: Record<AlarmTier, number> = {
  CRITICAL: 0,
  WARNING: 1,
  ADVISORY: 2,
};

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function AlarmFeed({
  alarms,
  filterMode,
  selectedBedId,
  onAcknowledge,
  onSnooze,
  onEscalate,
  onResolve,
}: AlarmFeedProps) {
  const [feedTab, setFeedTab] = useState<'ACTIVE' | 'SUPPRESSED'>('ACTIVE');
  const [snoozingId, setSnoozingId] = useState<string | null>(null);
  const [snoozeMinutes, setSnoozeMinutes] = useState<2 | 5>(2);
  const [snoozeReason, setSnoozeReason] = useState<string>(SNOOZE_REASONS[0]);

  const bedFiltered = selectedBedId
    ? alarms.filter((a) => a.bedId === selectedBedId)
    : alarms;

  const suppressedAlarms = bedFiltered
    .filter((a) => a.isSuppressed)
    .slice(0, 60);

  // In SMART_AI mode: hide suppressed from main feed and sort CRITICAL pinned to top
  // In RAW_MONITOR mode: show ALL alarms (including suppressed artifacts) chronologically
  const mainFeedAlarms = (
    filterMode === 'SMART_AI'
      ? bedFiltered.filter((a) => !a.isSuppressed && a.status !== 'RESOLVED')
      : bedFiltered.filter((a) => a.status !== 'RESOLVED')
  )
    .slice(0, 60)
    .sort((a, b) => {
      if (filterMode === 'SMART_AI') {
        const tierDiff = TIER_ORDER[a.tier] - TIER_ORDER[b.tier];
        if (tierDiff !== 0) return tierDiff;
      }
      return b.createdAt - a.createdAt;
    });

  const handleConfirmSnooze = async (id: string) => {
    if (!snoozeReason.trim()) return;
    await onSnooze(id, snoozeMinutes, snoozeReason);
    setSnoozingId(null);
  };

  const displayList = feedTab === 'SUPPRESSED' ? suppressedAlarms : mainFeedAlarms;

  return (
    <aside className="flex h-full flex-col rounded-xl border border-slate-800 bg-slate-900/80">
      {/* Feed Header */}
      <div className="border-b border-slate-800 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {filterMode === 'SMART_AI' ? (
              <Sparkles className="h-4 w-4 text-cyan-400" />
            ) : (
              <Filter className="h-4 w-4 text-amber-400" />
            )}
            <h2 className="text-sm font-bold text-white">
              {filterMode === 'SMART_AI'
                ? 'Prioritized AI Alarm Feed'
                : 'Unfiltered Raw Monitor Feed'}
            </h2>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              filterMode === 'SMART_AI'
                ? 'bg-cyan-500/15 text-cyan-300'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {mainFeedAlarms.length} Active
          </span>
        </div>

        {/* Feed Sub-tabs */}
        <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-950/80 p-1">
          <button
            type="button"
            onClick={() => setFeedTab('ACTIVE')}
            className={`rounded-md py-1.5 text-xs font-semibold transition ${
              feedTab === 'ACTIVE'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Actionable Feed ({mainFeedAlarms.length})
          </button>
          <button
            type="button"
            onClick={() => setFeedTab('SUPPRESSED')}
            className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold transition ${
              feedTab === 'SUPPRESSED'
                ? 'bg-slate-800 text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BellOff className="h-3 w-3" />
            Suppressed Log ({suppressedAlarms.length})
          </button>
        </div>
      </div>

      {/* Alarm List */}
      <div className="flex-1 space-y-2.5 overflow-y-auto p-3 max-h-[760px]">
        {displayList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
            <CheckCircle2 className="mb-2 h-8 w-8 text-emerald-500/60" />
            <p className="text-sm font-medium text-slate-300">No active alarms in this view</p>
            <p className="mt-1 text-xs text-slate-500">
              Switch Simulation Mode to Artifact Storm or Code Blue to test triage.
            </p>
          </div>
        ) : (
          displayList.map((alm) => {
            const tierBadge =
              alm.tier === 'CRITICAL'
                ? 'bg-rose-500 text-white'
                : alm.tier === 'WARNING'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40';

            const cardBorder =
              alm.isSuppressed && feedTab === 'SUPPRESSED'
                ? 'border-slate-800 bg-slate-950/60 opacity-85'
                : alm.tier === 'CRITICAL'
                ? 'border-rose-500/70 bg-rose-950/25'
                : alm.tier === 'WARNING'
                ? 'border-amber-500/50 bg-amber-950/10'
                : 'border-slate-800 bg-slate-950/60';

            return (
              <div
                key={alm.id}
                className={`rounded-xl border p-3 transition ${cardBorder}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {alm.tier === 'CRITICAL' ? (
                      <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                    ) : alm.tier === 'WARNING' ? (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                    ) : (
                      <Info className="h-4 w-4 shrink-0 text-sky-400" />
                    )}
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${tierBadge}`}>
                      {alm.tier}
                    </span>
                    <span className="text-xs font-bold text-white">
                      {alm.bedNumber} · {alm.patientInitials}
                    </span>
                  </div>
                  <span className="tabular-nums text-[11px] text-slate-400">
                    {formatTime(alm.createdAt)}
                  </span>
                </div>

                <div className="mt-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-sm font-semibold text-slate-100">{alm.title}</h3>
                    {alm.isCorrelated && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300 ring-1 ring-cyan-500/30">
                        <GitMerge className="h-2.5 w-2.5" />
                        AI Correlated ({alm.rawCountEquivalent}→1)
                      </span>
                    )}
                    {alm.isSuppressed && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        <BellOff className="h-2.5 w-2.5 text-cyan-400" />
                        Suppressed
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{alm.clinicalDetail}</p>

                  {alm.correlatedFrom && alm.correlatedFrom.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {alm.correlatedFrom.map((src) => (
                        <span
                          key={src}
                          className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300 ring-1 ring-slate-700"
                        >
                          {src}
                        </span>
                      ))}
                    </div>
                  )}

                  {alm.suppressionReason && (
                    <p className="mt-1.5 rounded bg-slate-900/90 px-2 py-1 text-[11px] text-cyan-300">
                      Filter Rule: {alm.suppressionReason}
                    </p>
                  )}
                </div>

                {/* Status Badges */}
                {(alm.status === 'ACKNOWLEDGED' ||
                  alm.status === 'SNOOZED' ||
                  alm.status === 'ESCALATED') && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                      {alm.status}
                      {alm.responseTimeSec ? ` (${alm.responseTimeSec}s)` : ''}
                    </span>
                    {alm.snoozeReason && (
                      <span className="text-slate-400">Reason: {alm.snoozeReason}</span>
                    )}
                    {alm.escalatedTo && (
                      <span className="text-rose-300">Paged: {alm.escalatedTo}</span>
                    )}
                  </div>
                )}

                {/* Nursing Workflow Action Bar */}
                {feedTab === 'ACTIVE' && !alm.isSuppressed && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2">
                    {alm.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => void onAcknowledge(alm.id)}
                        className="rounded-md bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-500/30"
                      >
                        Acknowledge
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        setSnoozingId(snoozingId === alm.id ? null : alm.id)
                      }
                      className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                    >
                      <Clock className="h-3 w-3" />
                      Snooze
                    </button>

                    {alm.status !== 'ESCALATED' && (
                      <button
                        type="button"
                        onClick={() => void onEscalate(alm.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2 py-1 text-[11px] font-semibold text-rose-300 ring-1 ring-rose-500/30 hover:bg-rose-500/25"
                      >
                        <PhoneForwarded className="h-3 w-3" />
                        Escalate
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void onResolve(alm.id)}
                      className="ml-auto rounded-md bg-cyan-500/15 px-2 py-1 text-[11px] font-semibold text-cyan-300 ring-1 ring-cyan-500/30 hover:bg-cyan-500/25"
                    >
                      Resolve
                    </button>
                  </div>
                )}

                {/* Snooze Inline Clinical Reason Selector */}
                {snoozingId === alm.id && (
                  <div className="mt-2 rounded-lg border border-slate-700 bg-slate-900 p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-200">
                        Snooze Duration &amp; Clinical Reason (Required)
                      </span>
                      <div className="flex gap-1">
                        {([2, 5] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setSnoozeMinutes(m)}
                            className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                              snoozeMinutes === m
                                ? 'bg-cyan-500 text-slate-950'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {m}m
                          </button>
                        ))}
                      </div>
                    </div>
                    <select
                      value={snoozeReason}
                      onChange={(e) => setSnoozeReason(e.target.value)}
                      className="mt-2 w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200"
                    >
                      {SNOOZE_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    <div className="mt-2 flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSnoozingId(null)}
                        className="rounded px-2 py-1 text-[11px] text-slate-400 hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleConfirmSnooze(alm.id)}
                        className="rounded bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-400"
                      >
                        Confirm Snooze ({snoozeMinutes}m)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
