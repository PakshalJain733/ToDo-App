import { describe, expect, it } from 'vitest';
import { getDatePresetRange } from './datePresets.js';

// Wednesday, Dec 16, 2026 14:30:00 local
const NOW = new Date(2026, 11, 16, 14, 30, 0, 0);

describe('getDatePresetRange', () => {
  it('computes today local day boundaries and includes tz', () => {
    const range = getDatePresetRange('today', NOW);
    const from = new Date(range.dueFrom);
    const to = new Date(range.dueTo);
    expect(from.getFullYear()).toBe(2026);
    expect(from.getDate()).toBe(16);
    expect(from.getHours()).toBe(0);
    expect(to.getDate()).toBe(16);
    expect(to.getHours()).toBe(23);
    expect(to.getMinutes()).toBe(59);
    expect(typeof range.tz).toBe('string');
    expect(range.tz.length).toBeGreaterThan(0);
  });

  it('computes Monday-Sunday this_week range', () => {
    const range = getDatePresetRange('this_week', NOW);
    const from = new Date(range.dueFrom);
    const to = new Date(range.dueTo);
    expect(from.getDay()).toBe(1); // Monday
    expect(from.getDate()).toBe(14);
    expect(to.getDay()).toBe(0); // Sunday
    expect(to.getDate()).toBe(20);
  });

  it('computes next_7 days inclusive range', () => {
    const range = getDatePresetRange('next_7', NOW);
    const from = new Date(range.dueFrom);
    const to = new Date(range.dueTo);
    expect(from.getDate()).toBe(16);
    expect(to.getDate()).toBe(22);
  });

  it('computes custom local day boundaries', () => {
    const range = getDatePresetRange('custom', NOW, { from: '2026-12-20', to: '2026-12-25' });
    const from = new Date(range.dueFrom);
    const to = new Date(range.dueTo);
    expect(from.getDate()).toBe(20);
    expect(from.getHours()).toBe(0);
    expect(to.getDate()).toBe(25);
    expect(to.getHours()).toBe(23);
    expect(range.label).toBe('2026-12-20 → 2026-12-25');
  });
});
