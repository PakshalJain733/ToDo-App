import { describe, expect, it } from 'vitest';
import {
  buildCompletionHeatmap,
  formatCompletedAgo,
  groupTasksByDay,
} from './taskGrouping.js';

// Wednesday, Dec 16, 2026 15:00:00 local time
const NOW = new Date(2026, 11, 16, 15, 0, 0, 0);

describe('groupTasksByDay', () => {
  it('groups tasks into Overdue, Today, Tomorrow, This week, Later, and No date', () => {
    const tasks = [
      { id: '1', status: 'pending', dueDate: new Date(2026, 11, 15, 10, 0).toISOString() },
      { id: '2', status: 'pending', dueDate: new Date(2026, 11, 16, 18, 0).toISOString() },
      { id: '3', status: 'pending', dueDate: new Date(2026, 11, 17, 9, 0).toISOString() },
      { id: '4', status: 'pending', dueDate: new Date(2026, 11, 20, 12, 0).toISOString() },
      { id: '5', status: 'pending', dueDate: new Date(2026, 11, 29, 9, 0).toISOString() },
      { id: '6', status: 'pending', dueDate: null },
      { id: '7', status: 'completed', dueDate: new Date(2026, 11, 15, 10, 0).toISOString() },
    ];

    const groups = groupTasksByDay(tasks, NOW);
    const byKey = Object.fromEntries(groups.map((g) => [g.key, g.tasks.map((t) => t.id)]));

    expect(byKey.overdue).toEqual(['1']);
    expect(byKey.today).toEqual(['2']);
    expect(byKey.tomorrow).toEqual(['3']);
    expect(byKey.this_week).toEqual(['4']);
    expect(byKey.later).toEqual(['5', '7']); // completed past task is NEVER overdue
    expect(byKey.no_date).toEqual(['6']);
  });
});

describe('formatCompletedAgo', () => {
  it('formats minutes, hours, and days', () => {
    expect(formatCompletedAgo(new Date(NOW.getTime() - 20_000).toISOString(), NOW.getTime())).toBe(
      'Completed just now'
    );
    expect(formatCompletedAgo(new Date(NOW.getTime() - 12 * 60_000).toISOString(), NOW.getTime())).toBe(
      'Completed 12m ago'
    );
    expect(formatCompletedAgo(new Date(NOW.getTime() - 2 * 3600_000).toISOString(), NOW.getTime())).toBe(
      'Completed 2h ago'
    );
    expect(formatCompletedAgo(new Date(NOW.getTime() - 3 * 86400_000).toISOString(), NOW.getTime())).toBe(
      'Completed 3d ago'
    );
  });
});

describe('buildCompletionHeatmap', () => {
  it('returns 28 daily cells with intensity levels', () => {
    const completed = [
      { completedAt: new Date(2026, 11, 16, 9, 0).toISOString() },
      { completedAt: new Date(2026, 11, 16, 11, 0).toISOString() },
      { completedAt: new Date(2026, 11, 16, 14, 0).toISOString() },
    ];
    const cells = buildCompletionHeatmap(completed, 28, NOW);
    expect(cells).toHaveLength(28);
    const todayCell = cells[cells.length - 1];
    expect(todayCell.count).toBe(3);
    expect(todayCell.level).toBe(3);
  });
});
