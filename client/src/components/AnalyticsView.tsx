import {
  Activity,
  BellOff,
  Clock,
  GitMerge,
  TrendingDown,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnalyticsSummary } from '../types';

interface AnalyticsViewProps {
  analytics: AnalyticsSummary | null;
  onOpenSurvey: () => void;
}

export function AnalyticsView({ analytics, onOpenSurvey }: AnalyticsViewProps) {
  if (!analytics) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        Loading evaluation analytics...
      </div>
    );
  }

  const preSurveys = analytics.surveys.filter((s) => s.phase === 'PRE_INTERVENTION');
  const postSurveys = analytics.surveys.filter((s) => s.phase === 'POST_INTERVENTION');

  const avg = (nums: number[]) =>
    nums.length ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1)) : 0;

  const preTlx = avg(preSurveys.map((s) => s.nasaTlx.overallScore));
  const postTlx = avg(postSurveys.map((s) => s.nasaTlx.overallScore));
  const preFatigue = avg(preSurveys.map((s) => s.alarmFatigueLikert.overallFatigueScore));
  const postFatigue = avg(postSurveys.map((s) => s.alarmFatigueLikert.overallFatigueScore));

  const surveyComparisonData = [
    {
      metric: 'NASA-TLX Workload (0-100)',
      PreIntervention: preTlx,
      PostIntervention: postTlx,
    },
    {
      metric: 'Alarm Fatigue (Likert ×20)',
      PreIntervention: Number((preFatigue * 20).toFixed(1)),
      PostIntervention: Number((postFatigue * 20).toFixed(1)),
    },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Alarm Burden Reduction
            </span>
            <TrendingDown className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-bold text-emerald-400">
              {analytics.burdenReductionPct}%
            </span>
            <span className="text-xs text-slate-400">fewer bedside interruptions</span>
          </div>
          <p className="mt-1.5 tabular-nums text-xs text-slate-300">
            Raw: <strong className="text-amber-300">{analytics.rawAlarmsPerHour}/hr</strong> →
            Actionable: <strong className="text-cyan-300">{analytics.actionableAlarmsPerHour}/hr</strong>
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Mean Alarm Response Time
            </span>
            <Clock className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-bold text-cyan-300">
              {analytics.postMeanResponseTimeSec}s
            </span>
            <span className="text-xs text-slate-400">
              vs {analytics.preMeanResponseTimeSec}s pre-AI
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Measured from alert onset to nurse acknowledgement
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Suppressed Artifacts
            </span>
            <BellOff className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-bold text-white">
              {analytics.suppressedCount}
            </span>
            <span className="text-xs text-slate-400">
              of {analytics.totalAlarms200Plus} logged events
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Transient SpO2 (&lt;5s), duplicate leads-off, motion spikes
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Correlated Critical Alerts
            </span>
            <GitMerge className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular-nums text-3xl font-bold text-rose-400">
              {analytics.correlatedCount}
            </span>
            <span className="text-xs text-slate-400">multi-parameter syntheses</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Consolidated Hemodynamic &amp; Respiratory distress alerts
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Raw vs Actionable Alarms/Hour */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <h3 className="text-sm font-bold text-white">
            Raw Alarms vs. SmartAlert Actionable Alarms (2-Hour Windows)
          </h3>
          <p className="mb-3 text-xs text-slate-400">
            Demonstrates non-actionable noise filtering across the 12-bed ICU
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.hourlyComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="hour" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    color: '#f8fafc',
                  }}
                />
                <Legend />
                <Bar dataKey="rawAlarms" name="Raw Monitor Alarms" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar
                  dataKey="actionableAlarms"
                  name="SmartAlert Actionable"
                  fill="#22d3ee"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Mean Response Time Trend */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <h3 className="text-sm font-bold text-white">
            Mean Alarm Response Time Trend (Seconds)
          </h3>
          <p className="mb-3 text-xs text-slate-400">
            Raw Monitor Mode (alarm fatigue delay) vs. SmartAlert AI Mode
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.responseTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} unit="s" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    color: '#f8fafc',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="rawModeSec"
                  name="Raw Mode (s)"
                  stroke="#fb7185"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="smartAiSec"
                  name="SmartAlert AI (s)"
                  stroke="#34d399"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pre vs Post Nursing Workload & Fatigue */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Pre vs. Post Nursing Workload &amp; Alarm Fatigue
              </h3>
              <p className="mb-3 text-xs text-slate-400">
                Aggregated from {preSurveys.length} Pre-Intervention &amp; {postSurveys.length} Post-Intervention assessments
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSurvey}
              className="rounded-lg bg-indigo-500/20 px-2.5 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-indigo-500/40 hover:bg-indigo-500/30"
            >
              + Add Assessment
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={surveyComparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="metric" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    color: '#f8fafc',
                  }}
                />
                <Legend />
                <Bar dataKey="PreIntervention" name="Pre-Intervention" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="PostIntervention" name="Post-Intervention (SmartAlert)" fill="#34d399" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Suppression Breakdown */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">
              Suppressed Non-Actionable Alarm Breakdown
            </h3>
          </div>
          <p className="mb-4 text-xs text-slate-400">
            Artifact categories silently routed to the non-actionable audit log
          </p>
          <div className="space-y-3">
            {analytics.suppressionBreakdown.map((item) => {
              const pct = analytics.suppressedCount
                ? Math.round((item.count / analytics.suppressedCount) * 100)
                : 0;
              return (
                <div key={item.reason}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">{item.reason}</span>
                    <span className="tabular-nums text-slate-400">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-cyan-400"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
