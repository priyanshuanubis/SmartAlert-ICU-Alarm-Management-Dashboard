import { AlarmEvent, BedProfile, WorkloadSurvey } from './types.js';

export function createInitialBeds(): BedProfile[] {
  const specs: Array<{
    id: string;
    bedNumber: string;
    patientInitials: string;
    age: number;
    sex: 'M' | 'F';
    diagnosis: string;
    acuity: 'HIGH' | 'MODERATE' | 'STABLE';
    attending: string;
    hr: number;
    spo2: number;
    abpSys: number;
    abpDia: number;
    rr: number;
    etco2: number;
  }> = [
    { id: 'bed-01', bedNumber: 'ICU-01', patientInitials: 'R.M.', age: 68, sex: 'M', diagnosis: 'Septic Shock (SIRS)', acuity: 'HIGH', attending: 'Dr. K. Patel', hr: 104, spo2: 94, abpSys: 96, abpDia: 58, rr: 22, etco2: 33 },
    { id: 'bed-02', bedNumber: 'ICU-02', patientInitials: 'E.T.', age: 54, sex: 'F', diagnosis: 'Post-CABG Day 1', acuity: 'MODERATE', attending: 'Dr. S. Lin', hr: 82, spo2: 98, abpSys: 118, abpDia: 72, rr: 16, etco2: 37 },
    { id: 'bed-03', bedNumber: 'ICU-03', patientInitials: 'J.K.', age: 73, sex: 'M', diagnosis: 'Acute Respiratory Distress (ARDS)', acuity: 'HIGH', attending: 'Dr. K. Patel', hr: 98, spo2: 91, abpSys: 105, abpDia: 64, rr: 24, etco2: 42 },
    { id: 'bed-04', bedNumber: 'ICU-04', patientInitials: 'M.A.', age: 47, sex: 'F', diagnosis: 'Diabetic Ketoacidosis', acuity: 'MODERATE', attending: 'Dr. R. Gomez', hr: 92, spo2: 99, abpSys: 112, abpDia: 68, rr: 21, etco2: 29 },
    { id: 'bed-05', bedNumber: 'ICU-05', patientInitials: 'L.W.', age: 61, sex: 'M', diagnosis: 'NSTEMI / Cardiogenic Risk', acuity: 'HIGH', attending: 'Dr. S. Lin', hr: 88, spo2: 95, abpSys: 102, abpDia: 62, rr: 19, etco2: 36 },
    { id: 'bed-06', bedNumber: 'ICU-06', patientInitials: 'A.S.', age: 39, sex: 'F', diagnosis: 'Status Epilepticus (Post-ictal)', acuity: 'STABLE', attending: 'Dr. N. Rao', hr: 76, spo2: 98, abpSys: 122, abpDia: 74, rr: 15, etco2: 38 },
    { id: 'bed-07', bedNumber: 'ICU-07', patientInitials: 'D.H.', age: 79, sex: 'M', diagnosis: 'GI Bleed / Hypovolemia', acuity: 'HIGH', attending: 'Dr. R. Gomez', hr: 108, spo2: 95, abpSys: 94, abpDia: 56, rr: 20, etco2: 34 },
    { id: 'bed-08', bedNumber: 'ICU-08', patientInitials: 'C.B.', age: 58, sex: 'F', diagnosis: 'COPD Exacerbation (NIV)', acuity: 'MODERATE', attending: 'Dr. K. Patel', hr: 90, spo2: 92, abpSys: 126, abpDia: 76, rr: 23, etco2: 46 },
    { id: 'bed-09', bedNumber: 'ICU-09', patientInitials: 'P.V.', age: 65, sex: 'M', diagnosis: 'Ischemic Stroke (Thrombolysis)', acuity: 'MODERATE', attending: 'Dr. N. Rao', hr: 74, spo2: 97, abpSys: 142, abpDia: 82, rr: 16, etco2: 37 },
    { id: 'bed-10', bedNumber: 'ICU-10', patientInitials: 'N.C.', age: 44, sex: 'F', diagnosis: 'Polytrauma / Rib Fractures', acuity: 'MODERATE', attending: 'Dr. S. Lin', hr: 96, spo2: 96, abpSys: 116, abpDia: 70, rr: 20, etco2: 35 },
    { id: 'bed-11', bedNumber: 'ICU-11', patientInitials: 'T.O.', age: 71, sex: 'M', diagnosis: 'Acute Kidney Injury / CRRT', acuity: 'STABLE', attending: 'Dr. R. Gomez', hr: 79, spo2: 97, abpSys: 124, abpDia: 72, rr: 17, etco2: 36 },
    { id: 'bed-12', bedNumber: 'ICU-12', patientInitials: 'S.F.', age: 52, sex: 'F', diagnosis: 'Pneumonia / Sepsis Watch', acuity: 'STABLE', attending: 'Dr. K. Patel', hr: 84, spo2: 96, abpSys: 118, abpDia: 71, rr: 18, etco2: 38 },
  ];

  return specs.map((s) => {
    const map = Math.round((s.abpSys + 2 * s.abpDia) / 3);
    return {
      id: s.id,
      bedNumber: s.bedNumber,
      patientInitials: s.patientInitials,
      age: s.age,
      sex: s.sex,
      diagnosis: s.diagnosis,
      acuity: s.acuity,
      attending: s.attending,
      baseline: {
        hr: s.hr,
        spo2: s.spo2,
        abpSys: s.abpSys,
        abpDia: s.abpDia,
        map,
        rr: s.rr,
        etco2: s.etco2,
      },
      vitals: {
        hr: s.hr,
        spo2: s.spo2,
        abpSys: s.abpSys,
        abpDia: s.abpDia,
        map,
        rr: s.rr,
        etco2: s.etco2,
        ecgWave: Array.from({ length: 40 }, () => 0),
        plethWave: Array.from({ length: 40 }, () => 0.5),
      },
      activeAlarmTier: null,
      transientArtifactTicks: 0,
      codeBlueActive: false,
    };
  });
}

export function createSeedAlarms(beds: BedProfile[]): AlarmEvent[] {
  const now = Date.now();
  const twelveHoursMs = 12 * 60 * 60 * 1000;
  const alarms: AlarmEvent[] = [];

  const suppressionTemplates = [
    {
      title: 'Transient SpO2 Drop (Artifact)',
      detail: 'SpO2 dipped to 86% for 3.2s; rapid recovery without HR/pleth morphology change.',
      reason: 'Transient SpO2 artifact (< 5s sensor motion)',
      tier: 'WARNING' as const,
    },
    {
      title: 'ECG Leads-Off (Duplicate)',
      detail: 'Repeated V2 lead impedance spike within 90s of active technical advisory.',
      reason: 'Duplicate ECG leads-off technical alert',
      tier: 'ADVISORY' as const,
    },
    {
      title: 'ABP Cuff/Line Motion Spike',
      detail: 'Brief damped arterial waveform artifact lasting 2.8s during patient repositioning.',
      reason: 'Motion artifact (non-physiological waveform)',
      tier: 'WARNING' as const,
    },
    {
      title: 'Mild Tachypnea (Transient)',
      detail: 'RR briefly reached 26/min for 4s during suctioning; returned to baseline.',
      reason: 'Transient respiratory artifact (< 5s)',
      tier: 'ADVISORY' as const,
    },
  ];

  const actionableTemplates = [
    {
      title: 'Hemodynamic Instability',
      detail: 'Correlated Sinus Tachycardia (HR 134 bpm) + Hypotension (ABP 82/48 mmHg).',
      tier: 'CRITICAL' as const,
      isCorrelated: true,
      correlatedFrom: ['Sinus Tachycardia (HR 134 bpm)', 'Hypotension (ABP 82/48 mmHg)'],
      rawCountEquivalent: 2,
    },
    {
      title: 'Acute Respiratory Distress',
      detail: 'Correlated Hypoxemia (SpO2 85%) + Tachypnea (RR 31/min) + EtCO2 rise.',
      tier: 'CRITICAL' as const,
      isCorrelated: true,
      correlatedFrom: ['Hypoxemia (SpO2 85%)', 'Tachypnea (RR 31/min)'],
      rawCountEquivalent: 2,
    },
    {
      title: 'Sustained Hypoxemia',
      detail: 'SpO2 remained < 89% for > 15s with valid plethysmography.',
      tier: 'WARNING' as const,
      isCorrelated: false,
      rawCountEquivalent: 1,
    },
    {
      title: 'Sinus Tachycardia Trend',
      detail: 'HR sustained at 124 bpm for > 60s above patient baseline.',
      tier: 'WARNING' as const,
      isCorrelated: false,
      rawCountEquivalent: 1,
    },
    {
      title: 'ECG Lead V1 Disconnected',
      detail: 'Check electrode adhesion on chest wall.',
      tier: 'ADVISORY' as const,
      isCorrelated: false,
      rawCountEquivalent: 1,
    },
  ];

  // Generate exactly 200 historical alarm events over the past 12 hours
  for (let i = 0; i < 200; i++) {
    const bed = beds[i % beds.length];
    const ageOffset = Math.floor(((199 - i) / 200) * twelveHoursMs);
    const createdAt = now - ageOffset;
    const isFirstHalfPre = i < 100; // First 6h = Pre-intervention baseline, Last 6h = SmartAlert AI active

    // ~62% of raw alarms are non-actionable/suppressed artifacts
    const isSuppressed = i % 10 < 6;

    if (isSuppressed) {
      const tpl = suppressionTemplates[i % suppressionTemplates.length];
      // In pre-intervention, nurses still had to respond slowly (~32-52s) to raw noise
      const responseTimeSec = isFirstHalfPre ? 32 + (i % 21) : undefined;
      alarms.push({
        id: `seed-alm-${String(i + 1).padStart(3, '0')}`,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        patientInitials: bed.patientInitials,
        title: tpl.title,
        clinicalDetail: tpl.detail,
        tier: tpl.tier,
        status: isFirstHalfPre ? 'RESOLVED' : 'SUPPRESSED',
        isSuppressed: true,
        suppressionReason: tpl.reason,
        isCorrelated: false,
        rawCountEquivalent: 1,
        createdAt,
        acknowledgedAt: responseTimeSec ? createdAt + responseTimeSec * 1000 : undefined,
        resolvedAt: createdAt + (responseTimeSec ? (responseTimeSec + 15) * 1000 : 4000),
        responseTimeSec,
        vitalsSnapshot: {
          hr: bed.baseline.hr + (i % 9) - 4,
          spo2: tpl.title.includes('SpO2') ? 86 : bed.baseline.spo2,
          abpSys: bed.baseline.abpSys,
          abpDia: bed.baseline.abpDia,
          rr: bed.baseline.rr,
          etco2: bed.baseline.etco2,
        },
      });
    } else {
      const tpl = actionableTemplates[i % actionableTemplates.length];
      // Response time is notably faster post-intervention (SmartAlert AI: 8-19s vs Raw: 28-49s)
      const responseTimeSec = isFirstHalfPre ? 28 + (i % 22) : 8 + (i % 12);
      alarms.push({
        id: `seed-alm-${String(i + 1).padStart(3, '0')}`,
        bedId: bed.id,
        bedNumber: bed.bedNumber,
        patientInitials: bed.patientInitials,
        title: tpl.title,
        clinicalDetail: tpl.detail,
        tier: tpl.tier,
        status: 'RESOLVED',
        isSuppressed: false,
        isCorrelated: tpl.isCorrelated,
        correlatedFrom: tpl.correlatedFrom,
        rawCountEquivalent: tpl.rawCountEquivalent,
        createdAt,
        acknowledgedAt: createdAt + responseTimeSec * 1000,
        resolvedAt: createdAt + (responseTimeSec + 45) * 1000,
        responseTimeSec,
        vitalsSnapshot: {
          hr: tpl.title.includes('Hemodynamic') || tpl.title.includes('Tachycardia') ? 130 : bed.baseline.hr,
          spo2: tpl.title.includes('Hypoxemia') || tpl.title.includes('Respiratory') ? 86 : bed.baseline.spo2,
          abpSys: tpl.title.includes('Hemodynamic') ? 82 : bed.baseline.abpSys,
          abpDia: tpl.title.includes('Hemodynamic') ? 48 : bed.baseline.abpDia,
          rr: tpl.title.includes('Respiratory') ? 31 : bed.baseline.rr,
          etco2: bed.baseline.etco2,
        },
      });
    }
  }

  return alarms;
}

export function createSeedSurveys(): WorkloadSurvey[] {
  const now = Date.now();
  return [
    {
      id: 'srv-pre-1',
      nurseId: 'RN-104 (ICU Day)',
      phase: 'PRE_INTERVENTION',
      createdAt: now - 8 * 3600 * 1000,
      nasaTlx: { mentalDemand: 82, temporalDemand: 78, effort: 76, frustration: 84, performance: 60, overallScore: 76 },
      alarmFatigueLikert: { desensitization: 4, missedTrust: 4, cognitiveOverload: 5, noiseStress: 4, overallFatigueScore: 4.25 },
    },
    {
      id: 'srv-pre-2',
      nurseId: 'RN-209 (ICU Night)',
      phase: 'PRE_INTERVENTION',
      createdAt: now - 7 * 3600 * 1000,
      nasaTlx: { mentalDemand: 75, temporalDemand: 80, effort: 74, frustration: 79, performance: 55, overallScore: 73 },
      alarmFatigueLikert: { desensitization: 4, missedTrust: 4, cognitiveOverload: 4, noiseStress: 5, overallFatigueScore: 4.25 },
    },
    {
      id: 'srv-pre-3',
      nurseId: 'RN-118 (Charge RN)',
      phase: 'PRE_INTERVENTION',
      createdAt: now - 6.5 * 3600 * 1000,
      nasaTlx: { mentalDemand: 85, temporalDemand: 82, effort: 80, frustration: 86, performance: 62, overallScore: 79 },
      alarmFatigueLikert: { desensitization: 5, missedTrust: 4, cognitiveOverload: 5, noiseStress: 4, overallFatigueScore: 4.5 },
    },
    {
      id: 'srv-post-1',
      nurseId: 'RN-104 (ICU Day)',
      phase: 'POST_INTERVENTION',
      createdAt: now - 2 * 3600 * 1000,
      nasaTlx: { mentalDemand: 42, temporalDemand: 38, effort: 40, frustration: 28, performance: 85, overallScore: 37 },
      alarmFatigueLikert: { desensitization: 2, missedTrust: 2, cognitiveOverload: 2, noiseStress: 2, overallFatigueScore: 2.0 },
    },
    {
      id: 'srv-post-2',
      nurseId: 'RN-209 (ICU Night)',
      phase: 'POST_INTERVENTION',
      createdAt: now - 1.5 * 3600 * 1000,
      nasaTlx: { mentalDemand: 46, temporalDemand: 42, effort: 44, frustration: 32, performance: 82, overallScore: 41 },
      alarmFatigueLikert: { desensitization: 2, missedTrust: 2, cognitiveOverload: 3, noiseStress: 2, overallFatigueScore: 2.25 },
    },
    {
      id: 'srv-post-3',
      nurseId: 'RN-118 (Charge RN)',
      phase: 'POST_INTERVENTION',
      createdAt: now - 1 * 3600 * 1000,
      nasaTlx: { mentalDemand: 38, temporalDemand: 35, effort: 36, frustration: 25, performance: 88, overallScore: 34 },
      alarmFatigueLikert: { desensitization: 2, missedTrust: 1, cognitiveOverload: 2, noiseStress: 2, overallFatigueScore: 1.75 },
    },
  ];
}
