const GROUP_ORDER = [
  { key: 'overdue', label: 'Overdue' },
  { key: 'today', label: 'Today' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'this_week', label: 'This week' },
  { key: 'later', label: 'Later' },
  { key: 'no_date', label: 'No date' },
];

function startOfDay(date) {
  const d = new Date(date.getTime());
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Groups tasks into Overdue / Today / Tomorrow / This week / Later / No date
 * using the user's local calendar boundaries. Completed tasks are never overdue.
 */
export function groupTasksByDay(tasks = [], now = new Date()) {
  const buckets = {
    overdue: [],
    today: [],
    tomorrow: [],
    this_week: [],
    later: [],
    no_date: [],
  };

  const todayStart = startOfDay(now);
  const tomorrowStart = new Date(todayStart.getTime());
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);
  const dayAfterStart = new Date(todayStart.getTime());
  dayAfterStart.setDate(dayAfterStart.getDate() + 2);
  const nextWeekStart = new Date(todayStart.getTime());
  nextWeekStart.setDate(nextWeekStart.getDate() + 7);

  for (const task of tasks) {
    if (!task.dueDate) {
      buckets.no_date.push(task);
      continue;
    }

    const due = new Date(task.dueDate);
    if (Number.isNaN(due.getTime())) {
      buckets.no_date.push(task);
      continue;
    }

    if (task.status === 'pending' && due.getTime() < now.getTime()) {
      buckets.overdue.push(task);
      continue;
    }

    const dueStart = startOfDay(due);
    if (dueStart.getTime() === todayStart.getTime()) {
      buckets.today.push(task);
    } else if (dueStart.getTime() === tomorrowStart.getTime()) {
      buckets.tomorrow.push(task);
    } else if (dueStart.getTime() >= dayAfterStart.getTime() && dueStart.getTime() < nextWeekStart.getTime()) {
      buckets.this_week.push(task);
    } else if (dueStart.getTime() >= nextWeekStart.getTime()) {
      buckets.later.push(task);
    } else {
      // Completed tasks with past due dates fall under Today/Later cleanly (never Overdue)
      buckets.later.push(task);
    }
  }

  return GROUP_ORDER.filter((g) => buckets[g.key].length > 0).map((g) => ({
    ...g,
    tasks: buckets[g.key],
  }));
}

/**
 * Formats a completedAt timestamp as "Completed just now", "Completed 2h ago", "Completed 3d ago".
 */
export function formatCompletedAgo(completedIso, nowMs = Date.now()) {
  if (!completedIso) return 'Completed';
  const completedMs = new Date(completedIso).getTime();
  if (Number.isNaN(completedMs)) return 'Completed';

  const diffMin = Math.max(0, Math.floor((nowMs - completedMs) / 60000));
  if (diffMin < 1) return 'Completed just now';
  if (diffMin < 60) return `Completed ${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Completed ${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `Completed ${diffDays}d ago`;
}

/**
 * Computes a local YYYY-MM-DD key from a Date.
 */
export function toLocalDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Builds a 28-day heatmap array ending today from completed tasks.
 */
export function buildCompletionHeatmap(completedTasks = [], days = 28, now = new Date()) {
  const counts = new Map();
  for (const t of completedTasks) {
    if (!t.completedAt) continue;
    const d = new Date(t.completedAt);
    if (Number.isNaN(d.getTime())) continue;
    const key = toLocalDateKey(d);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const cells = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now.getTime());
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    const count = counts.get(key) || 0;
    const level = count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;
    cells.push({
      date: key,
      label: new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(d),
      weekday: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(d),
      count,
      level,
    });
  }
  return cells;
}
