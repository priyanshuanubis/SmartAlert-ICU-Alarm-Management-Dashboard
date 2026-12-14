import { useState } from 'react';
import { ClipboardCheck, X } from 'lucide-react';

interface WorkloadSurveyModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    nurseId: string;
    phase: 'PRE_INTERVENTION' | 'POST_INTERVENTION';
    nasaTlx: {
      mentalDemand: number;
      temporalDemand: number;
      effort: number;
      frustration: number;
      performance: number;
    };
    alarmFatigueLikert: {
      desensitization: number;
      missedTrust: number;
      cognitiveOverload: number;
      noiseStress: number;
    };
  }) => Promise<void>;
}

export function WorkloadSurveyModal({ open, onClose, onSubmit }: WorkloadSurveyModalProps) {
  const [nurseId, setNurseId] = useState('RN-305 (ICU Shift)');
  const [phase, setPhase] = useState<'PRE_INTERVENTION' | 'POST_INTERVENTION'>('POST_INTERVENTION');

  const [mentalDemand, setMentalDemand] = useState(40);
  const [temporalDemand, setTemporalDemand] = useState(35);
  const [effort, setEffort] = useState(38);
  const [frustration, setFrustration] = useState(25);
  const [performance, setPerformance] = useState(85);

  const [desensitization, setDesensitization] = useState(2);
  const [missedTrust, setMissedTrust] = useState(2);
  const [cognitiveOverload, setCognitiveOverload] = useState(2);
  const [noiseStress, setNoiseStress] = useState(2);

  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        nurseId,
        phase,
        nasaTlx: { mentalDemand, temporalDemand, effort, frustration, performance },
        alarmFatigueLikert: { desensitization, missedTrust, cognitiveOverload, noiseStress },
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-[#0F172A] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Nursing Workload &amp; Alarm Fatigue Assessment
              </h2>
              <p className="text-xs text-slate-400">
                Simplified NASA-TLX (0–100) &amp; Alarm Fatigue Likert Scale (1–5)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Nurse Identifier / Shift
              </label>
              <input
                type="text"
                required
                value={nurseId}
                onChange={(e) => setNurseId(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Study Evaluation Phase
              </label>
              <select
                value={phase}
                onChange={(e) =>
                  setPhase(e.target.value as 'PRE_INTERVENTION' | 'POST_INTERVENTION')
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-cyan-500 focus:outline-none"
              >
                <option value="PRE_INTERVENTION">Pre-Intervention (Raw Monitor)</option>
                <option value="POST_INTERVENTION">Post-Intervention (SmartAlert AI)</option>
              </select>
            </div>
          </div>

          {/* NASA-TLX */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-cyan-300">
              Part 1: Simplified NASA-TLX Workload Subscales (0 = Low, 100 = High)
            </h3>
            <div className="space-y-3">
              {[
                { label: 'Mental Demand (Cognitive triage effort)', val: mentalDemand, set: setMentalDemand },
                { label: 'Temporal Demand (Time pressure during alarms)', val: temporalDemand, set: setTemporalDemand },
                { label: 'Effort (Physical & mental exertion)', val: effort, set: setEffort },
                { label: 'Frustration (Irritation / stress from noise)', val: frustration, set: setFrustration },
                { label: 'Perceived Performance (100 = Optimal clinical response)', val: performance, set: setPerformance },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">{item.label}</span>
                    <span className="tabular-nums font-bold text-cyan-300">{item.val}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={item.val}
                    onChange={(e) => item.set(Number(e.target.value))}
                    className="mt-1 w-full accent-cyan-400"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Alarm Fatigue Likert */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-indigo-300">
              Part 2: Alarm Fatigue Likert Survey (1 = Strongly Disagree, 5 = Strongly Agree)
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { label: 'Desensitization to frequent alarms', val: desensitization, set: setDesensitization },
                { label: 'Difficulty trusting alarm urgency', val: missedTrust, set: setMissedTrust },
                { label: 'Cognitive overload during shift', val: cognitiveOverload, set: setCognitiveOverload },
                { label: 'Auditory noise stress at station', val: noiseStress, set: setNoiseStress },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                  <div className="text-xs text-slate-300">{item.label}</div>
                  <div className="mt-2 flex items-center justify-between gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => item.set(n)}
                        className={`flex-1 rounded py-1 text-xs font-bold transition ${
                          item.val === n
                            ? 'bg-indigo-500 text-white'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Submit Evaluation Survey'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
