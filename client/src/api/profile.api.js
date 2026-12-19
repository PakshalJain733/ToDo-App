import { apiFetch } from './client';

export const profileApi = {
  get: () => apiFetch('/api/profile'),
  update: (payload) => apiFetch('/api/profile', { method: 'PATCH', body: payload }),
  changePassword: (payload) =>
    apiFetch('/api/profile/password', { method: 'PATCH', body: payload }),
};
