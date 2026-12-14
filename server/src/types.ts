export type AlarmTier = 'CRITICAL' | 'WARNING' | 'ADVISORY';

export type AlarmStatus =
  | 'ACTIVE'
  | 'ACKNOWLEDGED'
  | 'SNOOZED'
  | 'ESCALATED'
  | 'RESOLVED'
  | 'SUPPRESSED';

export type SimulationMode = 'NORMAL' | 'ARTIFACT_STORM' | 'CODE_BLUE';
export type FilterMode = 'SMART_AI' | 'RAW_MONITOR';

export interface VitalSigns {
  hr: number;
  spo2: number;
  abpSys: number;
  abpDia: number;
  map: number;
  rr: number;
  etco2: number;
  ecgWave: number[];
  plethWave: number[];
}

export interface BedProfile {
  id: string;
  bedNumber: string;
  patientInitials: string;
  age: number;
  sex: 'M' | 'F';
  diagnosis: string;
  acuity: 'HIGH' | 'MODERATE' | 'STABLE';
  attending: string;
  baseline: {
    hr: number;
    spo2: number;
    abpSys: number;
    abpDia: number;
    map: number;
    rr: number;
    etco2: number;
  };
  vitals: VitalSigns;
  activeAlarmTier: AlarmTier | null;
  transientArtifactTicks: number;
  codeBlueActive: boolean;
}

export interface VitalsSnapshot {
  hr: number;
  spo2: number;
  abpSys: number;
  abpDia: number;
  rr: number;
  etco2: number;
}

export interface AlarmEvent {
  id: string;
  bedId: string;
  bedNumber: string;
  patientInitials: string;
  title: string;
  clinicalDetail: string;
  tier: AlarmTier;
  status: AlarmStatus;
  isSuppressed: boolean;
  suppressionReason?: string;
  isCorrelated: boolean;
  correlatedFrom?: string[];
  rawCountEquivalent: number;
  createdAt: number;
  acknowledgedAt?: number;
  resolvedAt?: number;
  responseTimeSec?: number;
  snoozeUntil?: number;
  snoozeReason?: string;
  escalatedTo?: string;
  vitalsSnapshot: VitalsSnapshot;
}

export interface WorkloadSurvey {
  id: string;
  nurseId: string;
  phase: 'PRE_INTERVENTION' | 'POST_INTERVENTION';
  createdAt: number;
  nasaTlx: {
    mentalDemand: number;
    temporalDemand: number;
    effort: number;
    frustration: number;
    performance: number;
    overallScore: number;
  };
  alarmFatigueLikert: {
    desensitization: number;
    missedTrust: number;
    cognitiveOverload: number;
    noiseStress: number;
    overallFatigueScore: number;
  };
}

export interface DatabaseSchema {
  alarms: AlarmEvent[];
  surveys: WorkloadSurvey[];
}

export interface AnalyticsSummary {
  rawAlarmsPerHour: number;
  actionableAlarmsPerHour: number;
  burdenReductionPct: number;
  meanResponseTimeSec: number;
  preMeanResponseTimeSec: number;
  postMeanResponseTimeSec: number;
  totalAlarms200Plus: number;
  suppressedCount: number;
  correlatedCount: number;
  hourlyComparison: Array<{
    hour: string;
    rawAlarms: number;
    actionableAlarms: number;
    suppressedAlarms: number;
  }>;
  responseTrend: Array<{
    label: string;
    rawModeSec: number;
    smartAiSec: number;
  }>;
  suppressionBreakdown: Array<{
    reason: string;
    count: number;
  }>;
  surveys: WorkloadSurvey[];
}
