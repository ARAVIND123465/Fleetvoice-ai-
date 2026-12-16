export interface EstimatorInput {
  callsPerDay: number;
  minutesPerCall: number;
  aiSharePercent: number;
}

export interface EstimatorResult {
  monthlyHoursFreed: number;
  equivalentShifts: number;
}

const WORKING_DAYS_PER_MONTH = 26;
const HOURS_PER_SHIFT = 8;

export function calculateSavings({
  callsPerDay,
  minutesPerCall,
  aiSharePercent,
}: EstimatorInput): EstimatorResult {
  const dailyHours = (callsPerDay * minutesPerCall * (aiSharePercent / 100)) / 60;
  const monthlyHoursFreed = Math.round(dailyHours * WORKING_DAYS_PER_MONTH);
  const equivalentShifts = Math.round(monthlyHoursFreed / HOURS_PER_SHIFT);
  return {
    monthlyHoursFreed,
    equivalentShifts,
  };
}
