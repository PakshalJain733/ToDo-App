import { describe, expect, it } from 'vitest';
import { getPasswordStrength } from './passwordStrength.js';

describe('getPasswordStrength', () => {
  it('returns empty state for blank input', () => {
    const res = getPasswordStrength('');
    expect(res.score).toBe(0);
    expect(res.tone).toBe('empty');
  });

  it('flags passwords shorter than 8 characters', () => {
    const res = getPasswordStrength('Abc1!');
    expect(res.label).toBe('Too short');
    expect(res.tone).toBe('weak');
    expect(res.hint).toContain('3 more');
  });

  it('rates simple 8-char lowercase password as weak', () => {
    const res = getPasswordStrength('abcdefgh');
    expect(res.tone).toBe('weak');
  });

  it('rates mixed case + digits as fair or good', () => {
    const res = getPasswordStrength('Tempo2026');
    expect(['fair', 'good']).toContain(res.tone);
    expect(res.score).toBeGreaterThanOrEqual(2);
  });

  it('rates long mixed password with symbol as strong', () => {
    const res = getPasswordStrength('CalmFocus!2026#');
    expect(res.tone).toBe('strong');
    expect(res.score).toBe(4);
    expect(res.label).toBe('Strong');
  });
});
