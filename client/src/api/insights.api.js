import { apiFetch } from './client';
import { getBrowserTimeZone } from '../utils/time';

export const insightsApi = {
  get: (tz = getBrowserTimeZone()) =>
    apiFetch(`/api/insights?tz=${encodeURIComponent(tz)}`),
};
