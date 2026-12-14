import { BedProfile } from '../types';
import { BedCard } from './BedCard';

interface IcuGridProps {
  beds: BedProfile[];
  selectedBedId: string | null;
  onSelectBed: (bedId: string | null) => void;
}

export function IcuGrid({ beds, selectedBedId, onSelectBed }: IcuGridProps) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200">
            Live ICU Bed Telemetry (12 Beds)
          </h2>
          <p className="text-xs text-slate-400">
            Click any bed to filter the alarm feed; waveforms &amp; vitals stream at 1 Hz.
          </p>
        </div>
        {selectedBedId && (
          <button
            type="button"
            onClick={() => onSelectBed(null)}
            className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
          >
            Clear Bed Filter
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {beds.map((bed) => (
          <BedCard
            key={bed.id}
            bed={bed}
            selected={selectedBedId === bed.id}
            onSelect={(id) => onSelectBed(selectedBedId === id ? null : id)}
          />
        ))}
      </div>
    </section>
  );
}
