import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { AlarmFeed } from './components/AlarmFeed';
import { AnalyticsView } from './components/AnalyticsView';
import { HeaderBar } from './components/HeaderBar';
import { IcuGrid } from './components/IcuGrid';
import { WorkloadSurveyModal } from './components/WorkloadSurveyModal';
import {
  AlarmEvent,
  AnalyticsSummary,
  BedProfile,
  FilterMode,
  SimulationMode,
} from './types';
import { clinicalAudio } from './utils/audio';

export function App() {
  const [connected, setConnected] = useState(false);
  const [activeTab, setActiveTab] = useState<'MONITOR' | 'ANALYTICS'>('MONITOR');
  const [filterMode, setFilterMode] = useState<FilterMode>('SMART_AI');
  const [simMode, setSimMode] = useState<SimulationMode>('NORMAL');
  const [muted, setMuted] = useState(false);
  const [surveyOpen, setSurveyOpen] = useState(false);

  const [beds, setBeds] = useState<BedProfile[]>([]);
  const [alarms, setAlarms] = useState<AlarmEvent[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [selectedBedId, setSelectedBedId] = useState<string | null>(null);

  const filterModeRef = useRef<FilterMode>(filterMode);
  filterModeRef.current = filterMode;

  useEffect(() => {
    const socket: Socket = io({
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on(
      'init',
      (payload: {
        beds: BedProfile[];
        alarms: AlarmEvent[];
        simulationMode: SimulationMode;
        analytics: AnalyticsSummary;
      }) => {
        setBeds(payload.beds);
        setAlarms(payload.alarms);
        setSimMode(payload.simulationMode);
        setAnalytics(payload.analytics);
      }
    );

    socket.on(
      'telemetry:update',
      (payload: { beds: BedProfile[]; simulationMode: SimulationMode }) => {
        setBeds(payload.beds);
        setSimMode(payload.simulationMode);
      }
    );

    socket.on('simulation:mode', (mode: SimulationMode) => {
      setSimMode(mode);
    });

    socket.on('alarm:new', (alarm: AlarmEvent) => {
      setAlarms((prev) => [alarm, ...prev].slice(0, 250));

      // Play clinical tone if actionable, or if in RAW_MONITOR mode (unfiltered)
      const shouldSound =
        !alarm.isSuppressed || filterModeRef.current === 'RAW_MONITOR';
      if (shouldSound) {
        if (alarm.tier === 'CRITICAL') {
          clinicalAudio.playCritical();
        } else if (alarm.tier === 'WARNING') {
          clinicalAudio.playWarning();
        }
      }
    });

    socket.on('alarm:updated', (updated: AlarmEvent) => {
      setAlarms((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    });

    socket.on('analytics:update', (summary: AnalyticsSummary) => {
      setAnalytics(summary);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    clinicalAudio.setMuted(next);
  };

  const handleSimModeChange = async (mode: SimulationMode) => {
    setSimMode(mode);
    await fetch('/api/simulation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode }),
    });
  };

  const handleAcknowledge = async (id: string) => {
    await fetch(`/api/alarms/${id}/acknowledge`, { method: 'POST' });
  };

  const handleSnooze = async (id: string, minutes: 2 | 5, reason: string) => {
    await fetch(`/api/alarms/${id}/snooze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ minutes, reason }),
    });
  };

  const handleEscalate = async (id: string) => {
    await fetch(`/api/alarms/${id}/escalate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ escalatedTo: 'Dr. K. Patel (Intensivist)' }),
    });
  };

  const handleResolve = async (id: string) => {
    await fetch(`/api/alarms/${id}/resolve`, { method: 'POST' });
  };

  const handleSubmitSurvey = async (payload: {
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
  }) => {
    const res = await fetch('/api/surveys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = (await res.json()) as { analytics: AnalyticsSummary };
      setAnalytics(data.analytics);
    }
  };

  const visibleActiveAlarms = alarms.filter(
    (a) =>
      a.status !== 'RESOLVED' &&
      (filterMode === 'RAW_MONITOR' || !a.isSuppressed)
  );
  const criticalCount = visibleActiveAlarms.filter((a) => a.tier === 'CRITICAL').length;
  const warningCount = visibleActiveAlarms.filter((a) => a.tier === 'WARNING').length;

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100">
      <HeaderBar
        connected={connected}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        filterMode={filterMode}
        onFilterModeChange={setFilterMode}
        simMode={simMode}
        onSimModeChange={(m) => void handleSimModeChange(m)}
        muted={muted}
        onToggleMute={handleToggleMute}
        onOpenSurvey={() => setSurveyOpen(true)}
        criticalCount={criticalCount}
        warningCount={warningCount}
      />

      <main className="mx-auto max-w-[1680px] p-4">
        {activeTab === 'MONITOR' ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <IcuGrid
                beds={beds}
                selectedBedId={selectedBedId}
                onSelectBed={setSelectedBedId}
              />
            </div>
            <div className="lg:col-span-4">
              <AlarmFeed
                alarms={alarms}
                filterMode={filterMode}
                selectedBedId={selectedBedId}
                onAcknowledge={handleAcknowledge}
                onSnooze={handleSnooze}
                onEscalate={handleEscalate}
                onResolve={handleResolve}
              />
            </div>
          </div>
        ) : (
          <AnalyticsView
            analytics={analytics}
            onOpenSurvey={() => setSurveyOpen(true)}
          />
        )}
      </main>

      <WorkloadSurveyModal
        open={surveyOpen}
        onClose={() => setSurveyOpen(false)}
        onSubmit={handleSubmitSurvey}
      />
    </div>
  );
}

export default App;
