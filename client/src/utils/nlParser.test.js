import { describe, expect, it } from 'vitest';
import { parseQuickAdd } from './nlParser.js';

// Fixed reference: Wednesday, Dec 16, 2026 10:00:00 local time
const NOW = new Date(2026, 11, 16, 10, 0, 0, 0);

describe('parseQuickAdd natural-language parser', () => {
  it('parses title, tomorrow, time, and !high priority', () => {
    const result = parseQuickAdd('Submit report tomorrow 5pm !high', NOW);
    expect(result.title).toBe('Submit report');
    expect(result.priority).toBe('high');
    expect(result.hasParsedTokens).toBe(true);
    expect(result.dueDate.getFullYear()).toBe(2026);
    expect(result.dueDate.getMonth()).toBe(11);
    expect(result.dueDate.getDate()).toBe(17);
    expect(result.dueDate.getHours()).toBe(17);
    expect(result.dueDate.getMinutes()).toBe(0);
  });

  it('parses weekday, explicit minutes with am, and #low priority', () => {
    const result = parseQuickAdd('Dentist Fri 10:30am #low', NOW);
    expect(result.title).toBe('Dentist');
    expect(result.priority).toBe('low');
    expect(result.dueDate.getDay()).toBe(5); // Friday
    expect(result.dueDate.getDate()).toBe(18);
    expect(result.dueDate.getHours()).toBe(10);
    expect(result.dueDate.getMinutes()).toBe(30);
  });

  it('parses relative "in 3 days"', () => {
    const result = parseQuickAdd('Pay rent in 3 days', NOW);
    expect(result.title).toBe('Pay rent');
    expect(result.priority).toBeNull();
    expect(result.dueDate.getDate()).toBe(19);
  });

  it('parses "in 4 hours" accurately', () => {
    const result = parseQuickAdd('Check build in 4 hours', NOW);
    expect(result.title).toBe('Check build');
    expect(result.dueDate.getHours()).toBe(14);
    expect(result.dueDate.getMinutes()).toBe(0);
  });

  it('parses p1/p2/p3 shorthand priority and 24h time', () => {
    const result = parseQuickAdd('Deploy patch today 18:45 p2', NOW);
    expect(result.title).toBe('Deploy patch');
    expect(result.priority).toBe('medium');
    expect(result.dueDate.getDate()).toBe(16);
    expect(result.dueDate.getHours()).toBe(18);
    expect(result.dueDate.getMinutes()).toBe(45);
  });

  it('bumps time-only input to tomorrow if already passed today', () => {
    const result = parseQuickAdd('Morning stretch 7am', NOW);
    expect(result.title).toBe('Morning stretch');
    expect(result.dueDate.getDate()).toBe(17);
    expect(result.dueDate.getHours()).toBe(7);
  });

  it('leaves plain text unchanged when no tokens match', () => {
    const result = parseQuickAdd('Buy coffee beans', NOW);
    expect(result.title).toBe('Buy coffee beans');
    expect(result.priority).toBeNull();
    expect(result.dueDate).toBeNull();
    expect(result.hasParsedTokens).toBe(false);
  });

  it('parses ISO dates cleanly', () => {
    const result = parseQuickAdd('Renew passport 2027-01-10 !med', NOW);
    expect(result.title).toBe('Renew passport');
    expect(result.priority).toBe('medium');
    expect(result.dueDate.getFullYear()).toBe(2027);
    expect(result.dueDate.getMonth()).toBe(0);
    expect(result.dueDate.getDate()).toBe(10);
  });
});
