import { buildDeterministicForecastSeries } from '@/data/forecasts.mock';
import type {
  ForecastCategory,
  ForecastHorizonDays,
  ForecastSeries,
} from '@/types/prediction.types';

export function getDeterministicForecast(
  workspaceId: string,
  category: ForecastCategory,
  horizonDays: ForecastHorizonDays,
): ForecastSeries {
  return buildDeterministicForecastSeries(workspaceId, category, horizonDays);
}
