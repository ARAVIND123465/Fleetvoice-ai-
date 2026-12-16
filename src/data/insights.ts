export interface WeeklyCallPoint {
  day: string;
  calls: number;
}

export interface DonutSlice {
  name: string;
  value: number;
}

export const WEEKLY_CALLS_SAMPLE: ReadonlyArray<WeeklyCallPoint> = [
  { day: 'Mon', calls: 240 },
  { day: 'Tue', calls: 310 },
  { day: 'Wed', calls: 275 },
  { day: 'Thu', calls: 390 },
  { day: 'Fri', calls: 450 },
  { day: 'Sat', calls: 200 },
  { day: 'Sun', calls: 160 },
];

export const AI_RESOLUTION_SAMPLE_PERCENT = 82;

export const AI_RESOLUTION_DONUT: ReadonlyArray<DonutSlice> = [
  { name: 'Resolved by AI', value: AI_RESOLUTION_SAMPLE_PERCENT },
  { name: 'Escalated to human', value: 100 - AI_RESOLUTION_SAMPLE_PERCENT },
];

export const SUPPORTED_LANGUAGE_COUNT = 4;

export const STACK_INTEGRATIONS: ReadonlyArray<{ label: string; transform: string }> = [
  { label: 'TMS', transform: 'translateZ(44px)' },
  { label: 'SMS', transform: 'rotateY(90deg) translateZ(44px)' },
  { label: 'CRM', transform: 'rotateY(180deg) translateZ(44px)' },
  { label: 'GPS', transform: 'rotateY(-90deg) translateZ(44px)' },
  { label: 'API', transform: 'rotateX(90deg) translateZ(44px)' },
  { label: 'WA', transform: 'rotateX(-90deg) translateZ(44px)' },
];
