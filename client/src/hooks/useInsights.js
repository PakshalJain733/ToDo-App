import { useQuery } from '@tanstack/react-query';
import { insightsApi } from '../api/insights.api';
import { getBrowserTimeZone } from '../utils/time';
import { INSIGHTS_KEY } from './useTasks';

export function useInsights() {
  const tz = getBrowserTimeZone();
  return useQuery({
    queryKey: [...INSIGHTS_KEY, tz],
    queryFn: () => insightsApi.get(tz),
    staleTime: 30_000,
  });
}
