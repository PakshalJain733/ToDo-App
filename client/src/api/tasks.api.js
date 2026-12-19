import { apiFetch } from './client';

export function buildTasksQuery(params = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      sp.set(key, String(val));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const tasksApi = {
  list: (params) => apiFetch(`/api/tasks${buildTasksQuery(params)}`),
  get: (id) => apiFetch(`/api/tasks/${id}`),
  create: (payload) => apiFetch('/api/tasks', { method: 'POST', body: payload }),
  update: (id, payload) => apiFetch(`/api/tasks/${id}`, { method: 'PATCH', body: payload }),
  toggle: (id) => apiFetch(`/api/tasks/${id}/toggle`, { method: 'PATCH' }),
  remove: (id) => apiFetch(`/api/tasks/${id}`, { method: 'DELETE' }),
};
