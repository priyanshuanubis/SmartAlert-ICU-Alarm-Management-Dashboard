import { BedProfile } from '../types';

interface BedCardProps {
  bed: BedProfile;
  selected: boolean;
  onSelect: (bedId: string) => void;
}

function buildPolylinePoints(values: number[], height: number, min: number, max: number): string {
  if (!values || values.length === 0) return '';
  const width = 160;
  const range = max - min || 1;
  return values
    .map((v, idx) => {
      const x = (idx / Math.max(1, values.length - 1)) * width;
      const norm = (v - min) / range;
      const y = height - norm * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function BedCard({ bed, selected, onSelect }: BedCardProps) {
  const { vitals, activeAlarmTier } = bed;

  const tierStyles =
    activeAlarmTier === 'CRITICAL'
      ? 'border-rose-500/80 bg-rose-950/25 animate-critical-pulse'
      : activeAlarmTier === 'WARNING'
      ? 'border-amber-500/70 bg-amber-950/15'
      : activeAlarmTier === 'ADVISORY'
      ? 'border-sky-500/60 bg-slate-900/95'
      : 'border-slate-800 bg-slate-900/85 hover:border-slate-700';

  const ecgPoints = buildPolylinePoints(vitals.ecgWave, 26, -0.5, 1.1);
  const plethPoints = buildPolylinePoints(vitals.plethWave, 20, 0, 1);

  return (
    <button
      type="button"
      onClick={() => onSelect(bed.id)}
      className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${tierStyles} ${
        selected ? 'ring-2 ring-cyan-400' : ''
      }`}
    >
      {/* Top Row: Bed ID, Patient, Tier Badge */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-wide text-white">
              {bed.bedNumber}
            </span>
            <span className="text-xs font-medium text-slate-300">
              {bed.patientInitials} ({bed.age}{bed.sex})
            </span>
          </div>
          <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
            {bed.diagnosis}
          </p>
        </div>

        {activeAlarmTier ? (
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              activeAlarmTier === 'CRITICAL'
                ? 'bg-rose-500 text-white'
                : activeAlarmTier === 'WARNING'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
            }`}
          >
            {activeAlarmTier}
          </span>
        ) : (
          <span className="shrink-0 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
            STABLE
          </span>
        )}
      </div>

      {/* Live Mini Waveforms */}
      <div className="my-2.5 space-y-1 rounded-lg bg-[#070B14] px-2 py-1.5 ring-1 ring-slate-800/80">
        <svg viewBox="0 0 160 26" className="h-6 w-full overflow-visible">
          <polyline
            fill="none"
            stroke={activeAlarmTier === 'CRITICAL' ? '#fb7185' : '#34d399'}
            strokeWidth="1.5"
            strokeLinejoin="round"
            points={ecgPoints}
          />
        </svg>
        <svg viewBox="0 0 160 20" className="h-4 w-full overflow-visible">
          <polyline
            fill="none"
            stroke="#22d3ee"
            strokeWidth="1.4"
            strokeLinejoin="round"
            points={plethPoints}
          />
        </svg>
      </div>

      {/* Vitals Grid */}
      <div className="grid grid-cols-5 gap-1.5 text-center">
        <div className="rounded-md bg-slate-950/70 px-1 py-1">
          <div className="text-[10px] font-medium text-slate-400">HR</div>
          <div
            className={`tabular-nums text-sm font-bold ${
              vitals.hr > 120 || vitals.hr < 50 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {vitals.hr}
          </div>
        </div>

        <div className="rounded-md bg-slate-950/70 px-1 py-1">
          <div className="text-[10px] font-medium text-slate-400">SpO2</div>
          <div
            className={`tabular-nums text-sm font-bold ${
              vitals.spo2 < 90 ? 'text-rose-400' : 'text-cyan-400'
            }`}
          >
            {vitals.spo2}%
          </div>
        </div>

        <div className="col-span-2 rounded-md bg-slate-950/70 px-1 py-1">
          <div className="text-[10px] font-medium text-slate-400">ABP (MAP)</div>
          <div
            className={`tabular-nums text-xs font-bold leading-5 ${
              vitals.abpSys < 90 ? 'text-rose-400' : 'text-amber-300'
            }`}
          >
            {vitals.abpSys}/{vitals.abpDia}{' '}
            <span className="text-[10px] font-normal text-slate-400">({vitals.map})</span>
          </div>
        </div>

        <div className="rounded-md bg-slate-950/70 px-1 py-1">
          <div className="text-[10px] font-medium text-slate-400">RR/CO2</div>
          <div
            className={`tabular-nums text-xs font-bold leading-5 ${
              vitals.rr > 26 ? 'text-amber-400' : 'text-slate-200'
            }`}
          >
            {vitals.rr}/{vitals.etco2}
          </div>
        </div>
      </div>
    </button>
  );
}
