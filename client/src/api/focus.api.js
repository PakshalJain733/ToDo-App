import { apiFetch } from './client';
import { getBrowserTimeZone } from '../utils/time';

export const focusApi = {
  create: (payload) => apiFetch('/api/focus-sessions', { method: 'POST', body: payload }),
  getSummary: (days = 28, tz = getBrowserTimeZone()) =>
    apiFetch(`/api/focus-sessions/summary?days=${days}&tz=${encodeURIComponent(tz)}`),
  remove: (id) => apiFetch(`/api/focus-sessions/${id}`, { method: 'DELETE' }),
};
