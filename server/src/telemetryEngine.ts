import { Server } from 'socket.io';
import { SmartAlertStore } from './store.js';
import { computeAnalytics, evaluateCandidate, RawCandidate } from './triageEngine.js';
import { AlarmEvent, AlarmTier, BedProfile, SimulationMode } from './types.js';

export class TelemetryEngine {
  private simMode: SimulationMode = 'NORMAL';
  private tickCount = 0;
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private store: SmartAlertStore,
    private io: Server
  ) {}

  getSimulationMode(): SimulationMode {
    return this.simMode;
  }

  setSimulationMode(mode: SimulationMode): void {
    this.simMode = mode;

    // Reset codeBlue flags when leaving CODE_BLUE
    if (mode !== 'CODE_BLUE') {
      for (const bed of this.store.beds) {
        bed.codeBlueActive = false;
      }
    } else {
      // Immediately trigger a Code Blue event on ICU-03 (ARDS/High acuity)
      const target = this.store.beds[2] || this.store.beds[0];
      target.codeBlueActive = true;
      target.vitals.hr = 142;
      target.vitals.abpSys = 78;
      target.vitals.abpDia = 46;
      target.vitals.map = 57;
      target.vitals.spo2 = 84;
      target.vitals.rr = 32;
      void this.emitCandidate({ bed: target, kind: 'HEMODYNAMIC_INSTABILITY' });
    }

    if (mode === 'ARTIFACT_STORM') {
      // Immediately inject a couple of transient artifacts so the storm is felt right away
      void this.emitCandidate({ bed: this.store.beds[1], kind: 'TRANSIENT_SPO2_ARTIFACT' });
      void this.emitCandidate({ bed: this.store.beds[5], kind: 'DUPLICATE_LEADS_OFF' });
    }

    this.io.emit('simulation:mode', this.simMode);
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      void this.tick();
    }, 1000);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async emitCandidate(candidate: RawCandidate): Promise<void> {
    const alarm = evaluateCandidate(candidate, this.store.getAlarms());
    if (!alarm) return;
    await this.store.addAlarm(alarm);
    this.io.emit('alarm:new', alarm);
    this.io.emit('analytics:update', computeAnalytics(this.store.getAlarms(), this.store.getSurveys()));
  }

  private updateBedWaveforms(bed: BedProfile, phaseOffset: number): void {
    const ecg: number[] = [];
    const pleth: number[] = [];
    const hrFactor = bed.vitals.hr / 75;

    for (let i = 0; i < 40; i++) {
      const t = ((i / 40) * hrFactor + phaseOffset) % 1;
      // Synthetic QRS complex
      let y = 0;
      if (t > 0.12 && t < 0.18) y = 0.15;
      else if (t >= 0.22 && t < 0.25) y = -0.2;
      else if (t >= 0.25 && t < 0.29) y = 1.0;
      else if (t >= 0.29 && t < 0.33) y = -0.35;
      else if (t >= 0.44 && t < 0.56) y = 0.25;
      else y = (Math.random() - 0.5) * 0.04;
      ecg.push(Number(y.toFixed(2)));

      // Synthetic Plethysmograph
      const p =
        Math.sin(t * Math.PI * 2) * 0.4 +
        Math.sin(t * Math.PI * 4 - 0.8) * 0.15 +
        0.5;
      pleth.push(Number(Math.max(0.05, Math.min(0.98, p)).toFixed(2)));
    }

    bed.vitals.ecgWave = ecg;
    bed.vitals.plethWave = pleth;
  }

  private async tick(): Promise<void> {
    this.tickCount++;
    const now = Date.now();
    const alarms = this.store.getAlarms();

    // 1. Check snooze expirations
    let snoozeChanged = false;
    for (const alm of alarms) {
      if (alm.status === 'SNOOZED' && alm.snoozeUntil && alm.snoozeUntil <= now) {
        alm.status = 'ACTIVE';
        alm.snoozeUntil = undefined;
        snoozeChanged = true;
        this.io.emit('alarm:updated', alm);
      }
    }
    if (snoozeChanged) {
      // Persist asynchronously
      await this.store.updateAlarm(alarms[0]?.id || '', () => {});
    }

    // 2. Update vitals for all 12 beds
    for (let idx = 0; idx < this.store.beds.length; idx++) {
      const bed = this.store.beds[idx];
      const drift = () => (Math.random() - 0.5) * 2;

      if (bed.codeBlueActive) {
        bed.vitals.hr = Math.min(158, Math.max(132, bed.vitals.hr + drift() * 1.5));
        bed.vitals.abpSys = Math.min(86, Math.max(70, bed.vitals.abpSys + drift()));
        bed.vitals.abpDia = Math.min(54, Math.max(40, bed.vitals.abpDia + drift() * 0.7));
        bed.vitals.spo2 = Math.min(88, Math.max(81, bed.vitals.spo2 + drift() * 0.6));
        bed.vitals.rr = Math.min(36, Math.max(28, bed.vitals.rr + drift() * 0.5));
      } else {
        // Gentle mean reversion to baseline
        bed.vitals.hr += (bed.baseline.hr - bed.vitals.hr) * 0.2 + drift() * 1.2;
        bed.vitals.spo2 = Math.min(
          100,
          Math.max(84, bed.vitals.spo2 + (bed.baseline.spo2 - bed.vitals.spo2) * 0.25 + drift() * 0.4)
        );
        bed.vitals.abpSys += (bed.baseline.abpSys - bed.vitals.abpSys) * 0.2 + drift() * 1.4;
        bed.vitals.abpDia += (bed.baseline.abpDia - bed.vitals.abpDia) * 0.2 + drift() * 0.9;
        bed.vitals.rr = Math.max(10, bed.vitals.rr + (bed.baseline.rr - bed.vitals.rr) * 0.25 + drift() * 0.5);
        bed.vitals.etco2 = Math.max(22, bed.vitals.etco2 + (bed.baseline.etco2 - bed.vitals.etco2) * 0.25 + drift() * 0.4);
      }

      bed.vitals.map = Math.round((bed.vitals.abpSys + 2 * bed.vitals.abpDia) / 3);
      this.updateBedWaveforms(bed, (this.tickCount * 0.35 + idx * 0.13) % 1);

      // Compute highest active alarm tier for this bed
      const bedActive = alarms.filter(
        (a) =>
          a.bedId === bed.id &&
          !a.isSuppressed &&
          (a.status === 'ACTIVE' || a.status === 'ESCALATED')
      );
      let topTier: AlarmTier | null = null;
      if (bedActive.some((a) => a.tier === 'CRITICAL')) topTier = 'CRITICAL';
      else if (bedActive.some((a) => a.tier === 'WARNING')) topTier = 'WARNING';
      else if (bedActive.some((a) => a.tier === 'ADVISORY')) topTier = 'ADVISORY';
      bed.activeAlarmTier = topTier;
    }

    // 3. Generate simulated clinical/artifact events based on SimulationMode
    const randomBed = () =>
      this.store.beds[Math.floor(Math.random() * this.store.beds.length)];

    if (this.simMode === 'NORMAL') {
      if (this.tickCount % 7 === 0) {
        const artifactKinds: RawCandidate['kind'][] = [
          'TRANSIENT_SPO2_ARTIFACT',
          'DUPLICATE_LEADS_OFF',
          'MOTION_ARTIFACT',
        ];
        await this.emitCandidate({
          bed: randomBed(),
          kind: artifactKinds[this.tickCount % artifactKinds.length],
        });
      } else if (this.tickCount % 16 === 0) {
        const clinicalKinds: RawCandidate['kind'][] = [
          'SUSTAINED_HYPOXEMIA',
          'SINUS_TACHYCARDIA',
          'LEADS_OFF_ADVISORY',
        ];
        await this.emitCandidate({
          bed: randomBed(),
          kind: clinicalKinds[Math.floor(Math.random() * clinicalKinds.length)],
        });
      }
    } else if (this.simMode === 'ARTIFACT_STORM') {
      // Every 1-2 seconds, flood with transient SpO2 drops, duplicate leads-off, and motion spikes
      const stormKinds: RawCandidate['kind'][] = [
        'TRANSIENT_SPO2_ARTIFACT',
        'DUPLICATE_LEADS_OFF',
        'MOTION_ARTIFACT',
      ];
      const bed = randomBed();
      // Briefly dip SpO2 on display for 2s to visualize transient sensor artifact
      if (this.tickCount % 2 === 0) {
        bed.vitals.spo2 = 85;
      }
      await this.emitCandidate({
        bed,
        kind: stormKinds[this.tickCount % stormKinds.length],
      });
    } else if (this.simMode === 'CODE_BLUE') {
      if (this.tickCount % 10 === 0) {
        const target = this.store.beds[2] || this.store.beds[0];
        await this.emitCandidate({ bed: target, kind: 'RESPIRATORY_DISTRESS' });
      }
      if (this.tickCount % 5 === 0) {
        await this.emitCandidate({ bed: randomBed(), kind: 'TRANSIENT_SPO2_ARTIFACT' });
      }
    }

    // 4. Broadcast live telemetry snapshot to all connected dashboards
    this.io.emit('telemetry:update', {
      timestamp: now,
      simulationMode: this.simMode,
      beds: this.store.beds.map((b) => ({
        ...b,
        vitals: {
          ...b.vitals,
          hr: Math.round(b.vitals.hr),
          spo2: Math.round(b.vitals.spo2),
          abpSys: Math.round(b.vitals.abpSys),
          abpDia: Math.round(b.vitals.abpDia),
          rr: Math.round(b.vitals.rr),
          etco2: Math.round(b.vitals.etco2),
        },
      })),
    });
  }
}
