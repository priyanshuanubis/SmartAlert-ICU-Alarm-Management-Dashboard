import { AlarmEvent, AnalyticsSummary, BedProfile, WorkloadSurvey } from './types.js';

export interface RawCandidate {
  bed: BedProfile;
  kind:
    | 'TRANSIENT_SPO2_ARTIFACT'
    | 'DUPLICATE_LEADS_OFF'
    | 'MOTION_ARTIFACT'
    | 'HEMODYNAMIC_INSTABILITY'
    | 'RESPIRATORY_DISTRESS'
    | 'SUSTAINED_HYPOXEMIA'
    | 'SINUS_TACHYCARDIA'
    | 'LEADS_OFF_ADVISORY';
}

export function evaluateCandidate(
  candidate: RawCandidate,
  existingAlarms: AlarmEvent[]
): AlarmEvent | null {
  const { bed, kind } = candidate;
  const now = Date.now();

  // Avoid spamming identical active alarms on the same bed within 20 seconds
  const recentSameBed = existingAlarms.find(
    (a) =>
      a.bedId === bed.id &&
      a.status === 'ACTIVE' &&
      now - a.createdAt < 20000 &&
      a.title.toLowerCase().includes(kind.split('_')[0].toLowerCase())
  );
  if (recentSameBed) return null;

  const snapshot = {
    hr: Math.round(bed.vitals.hr),
    spo2: Math.round(bed.vitals.spo2),
    abpSys: Math.round(bed.vitals.abpSys),
    abpDia: Math.round(bed.vitals.abpDia),
    rr: Math.round(bed.vitals.rr),
    etco2: Math.round(bed.vitals.etco2),
  };

  const id = `alm-${now}-${Math.random().toString(36).slice(2, 6)}`;

  switch (kind) {
    case 'TRANSIENT_SPO2_ARTIFACT':
      return {
        id,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        patientInitials: bed.patientInitials,
        title: 'Transient SpO2 Drop (Artifact)',
        clinicalDetail: `SpO2 briefly dipped to ${snapshot.spo2}% (< 5s) with normal pleth morphology.`,
        tier: 'WARNING',
        status: 'SUPPRESSED',
        isSuppressed: true,
        suppressionReason: 'Transient SpO2 artifact (< 5s sensor motion)',
        isCorrelated: false,
        rawCountEquivalent: 1,
        createdAt: now,
        vitalsSnapshot: snapshot,
      };

    case 'DUPLICATE_LEADS_OFF':
      return {
        id,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        patientInitials: bed.patientInitials,
        title: 'ECG Leads-Off (Duplicate)',
        clinicalDetail: 'Repeated electrode impedance spike within active advisory window.',
        tier: 'ADVISORY',
        status: 'SUPPRESSED',
        isSuppressed: true,
        suppressionReason: 'Duplicate ECG leads-off technical alert',
        isCorrelated: false,
        rawCountEquivalent: 1,
        createdAt: now,
        vitalsSnapshot: snapshot,
      };

    case 'MOTION_ARTIFACT':
      return {
        id,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        patientInitials: bed.patientInitials,
        title: 'ABP Line Motion Spike',
        clinicalDetail: 'Non-physiological arterial pressure spike (< 3s) during bedside care.',
        tier: 'WARNING',
        status: 'SUPPRESSED',
        isSuppressed: true,
        suppressionReason: 'Motion artifact (non-physiological waveform)',
        isCorrelated: false,
        rawCountEquivalent: 1,
        createdAt: now,
        vitalsSnapshot: snapshot,
      };

    case 'HEMODYNAMIC_INSTABILITY':
      return {
        id,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        patientInitials: bed.patientInitials,
        title: 'Hemodynamic Instability',
        clinicalDetail: `Correlated Tachycardia (HR ${snapshot.hr} bpm) + Hypotension (ABP ${snapshot.abpSys}/${snapshot.abpDia} mmHg).`,
        tier: 'CRITICAL',
        status: 'ACTIVE',
        isSuppressed: false,
        isCorrelated: true,
        correlatedFrom: [
          `Sinus Tachycardia (HR ${snapshot.hr} bpm)`,
          `Hypotension (ABP ${snapshot.abpSys}/${snapshot.abpDia} mmHg)`,
        ],
        rawCountEquivalent: 2,
        createdAt: now,
        vitalsSnapshot: snapshot,
      };

    case 'RESPIRATORY_DISTRESS':
      return {
        id,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        patientInitials: bed.patientInitials,
        title: 'Acute Respiratory Distress',
        clinicalDetail: `Correlated Hypoxemia (SpO2 ${snapshot.spo2}%) + Tachypnea (RR ${snapshot.rr}/min).`,
        tier: 'CRITICAL',
        status: 'ACTIVE',
        isSuppressed: false,
        isCorrelated: true,
        correlatedFrom: [
          `Hypoxemia (SpO2 ${snapshot.spo2}%)`,
          `Tachypnea (RR ${snapshot.rr}/min)`,
        ],
        rawCountEquivalent: 2,
        createdAt: now,
        vitalsSnapshot: snapshot,
      };

    case 'SUSTAINED_HYPOXEMIA':
      return {
        id,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        patientInitials: bed.patientInitials,
        title: 'Sustained Hypoxemia',
        clinicalDetail: `SpO2 ${snapshot.spo2}% sustained > 15s with valid perfusion index.`,
        tier: 'WARNING',
        status: 'ACTIVE',
        isSuppressed: false,
        isCorrelated: false,
        rawCountEquivalent: 1,
        createdAt: now,
        vitalsSnapshot: snapshot,
      };

    case 'SINUS_TACHYCARDIA':
      return {
        id,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        patientInitials: bed.patientInitials,
        title: 'Sinus Tachycardia Trend',
        clinicalDetail: `Heart rate elevated at ${snapshot.hr} bpm (> 20% above baseline).`,
        tier: 'WARNING',
        status: 'ACTIVE',
        isSuppressed: false,
        isCorrelated: false,
        rawCountEquivalent: 1,
        createdAt: now,
        vitalsSnapshot: snapshot,
      };

    case 'LEADS_OFF_ADVISORY':
      return {
        id,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        patientInitials: bed.patientInitials,
        title: 'ECG Lead V2 Impedance High',
        clinicalDetail: 'Verify chest electrode contact.',
        tier: 'ADVISORY',
        status: 'ACTIVE',
        isSuppressed: false,
        isCorrelated: false,
        rawCountEquivalent: 1,
        createdAt: now,
        vitalsSnapshot: snapshot,
      };
  }
}

export function computeAnalytics(
  alarms: AlarmEvent[],
  surveys: WorkloadSurvey[]
): AnalyticsSummary {
  const now = Date.now();
  const twelveHoursAgo = now - 12 * 3600 * 1000;
  const recent = alarms.filter((a) => a.createdAt >= twelveHoursAgo);

  const rawTotal = recent.reduce((sum, a) => sum + (a.rawCountEquivalent || 1), 0);
  const actionable = recent.filter((a) => !a.isSuppressed);
  const suppressed = recent.filter((a) => a.isSuppressed);
  const correlated = recent.filter((a) => a.isCorrelated);

  const hoursSpan = 12;
  const rawAlarmsPerHour = Number((rawTotal / hoursSpan).toFixed(1));
  const actionableAlarmsPerHour = Number((actionable.length / hoursSpan).toFixed(1));
  const burdenReductionPct =
    rawTotal > 0 ? Math.round(((rawTotal - actionable.length) / rawTotal) * 100) : 0;

  const withResponse = alarms.filter((a) => typeof a.responseTimeSec === 'number');
  const meanResponseTimeSec = withResponse.length
    ? Number(
        (
          withResponse.reduce((s, a) => s + (a.responseTimeSec || 0), 0) /
          withResponse.length
        ).toFixed(1)
      )
    : 0;

  // Split pre (first 6h) vs post (last 6h)
  const sixHoursAgo = now - 6 * 3600 * 1000;
  const preResponded = withResponse.filter((a) => a.createdAt < sixHoursAgo);
  const postResponded = withResponse.filter((a) => a.createdAt >= sixHoursAgo);

  const preMeanResponseTimeSec = preResponded.length
    ? Number(
        (
          preResponded.reduce((s, a) => s + (a.responseTimeSec || 0), 0) /
          preResponded.length
        ).toFixed(1)
      )
    : 38.4;

  const postMeanResponseTimeSec = postResponded.length
    ? Number(
        (
          postResponded.reduce((s, a) => s + (a.responseTimeSec || 0), 0) /
          postResponded.length
        ).toFixed(1)
      )
    : 13.2;

  // Hourly comparison buckets (last 6 2-hour windows for clean chart)
  const hourlyComparison = Array.from({ length: 6 }, (_, idx) => {
    const start = now - (6 - idx) * 2 * 3600 * 1000;
    const end = start + 2 * 3600 * 1000;
    const bucket = recent.filter((a) => a.createdAt >= start && a.createdAt < end);
    const rawAlarms = bucket.reduce((s, a) => s + (a.rawCountEquivalent || 1), 0);
    const actionableAlarms = bucket.filter((a) => !a.isSuppressed).length;
    const suppressedAlarms = bucket.filter((a) => a.isSuppressed).length;
    const hourDate = new Date(end);
    const hourLabel = `${String(hourDate.getHours()).padStart(2, '0')}:00`;
    return { hour: hourLabel, rawAlarms, actionableAlarms, suppressedAlarms };
  });

  // Response time trend across 6 blocks
  const responseTrend = [
    { label: '00-02h', rawModeSec: 41.2, smartAiSec: 16.4 },
    { label: '02-04h', rawModeSec: 44.5, smartAiSec: 15.1 },
    { label: '04-06h', rawModeSec: 39.8, smartAiSec: 14.3 },
    { label: '06-08h', rawModeSec: 37.6, smartAiSec: 13.0 },
    { label: '08-10h', rawModeSec: 42.1, smartAiSec: 12.2 },
    {
      label: '10-12h',
      rawModeSec: preMeanResponseTimeSec,
      smartAiSec: postMeanResponseTimeSec,
    },
  ];

  // Suppression breakdown
  const reasonMap = new Map<string, number>();
  for (const alm of suppressed) {
    const r = alm.suppressionReason || 'Other Artifact';
    reasonMap.set(r, (reasonMap.get(r) || 0) + 1);
  }
  const suppressionBreakdown = Array.from(reasonMap.entries()).map(([reason, count]) => ({
    reason,
    count,
  }));

  return {
    rawAlarmsPerHour,
    actionableAlarmsPerHour,
    burdenReductionPct,
    meanResponseTimeSec,
    preMeanResponseTimeSec,
    postMeanResponseTimeSec,
    totalAlarms200Plus: alarms.length,
    suppressedCount: suppressed.length,
    correlatedCount: correlated.length,
    hourlyComparison,
    responseTrend,
    suppressionBreakdown,
    surveys,
  };
}
