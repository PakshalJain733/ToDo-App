const mongoose = require('mongoose');
const Task = require('../models/Task');
const { formatDateKey, getRecentDayWindow, shiftDateKey, resolveTimeZone } = require('../utils/time');

function formatDayLabel(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(utcDate);
}

async function getInsights(userId, rawTz) {
  const now = new Date();
  const tz = resolveTimeZone(rawTz);
  const ownerId = new mongoose.Types.ObjectId(userId);
  const { keys: last7Keys, start: weekStart, end: weekEnd } = getRecentDayWindow(7, now, tz);

  // Fetch all owner-scoped tasks needed for accurate TZ-aware metrics
  const tasks = await Task.find({ owner: ownerId })
    .select('status dueDate completedAt priority')
    .lean();

  const totalTasks = tasks.length;
  let pendingCount = 0;
  let overdueCount = 0;
  let completedTotal = 0;
  let completedThisWeek = 0;
  let completedWithDueDate = 0;
  let completedOnTime = 0;

  const dailyMap = new Map(last7Keys.map((k) => [k, 0]));
  const completedDaySet = new Set();
  const priorityBreakdown = { high: 0, medium: 0, low: 0 };

  for (const task of tasks) {
    if (priorityBreakdown[task.priority] !== undefined && task.status === 'pending') {
      priorityBreakdown[task.priority] += 1;
    }

    if (task.status === 'pending') {
      pendingCount += 1;
      if (task.dueDate && task.dueDate < now) {
        overdueCount += 1;
      }
    } else if (task.status === 'completed') {
      completedTotal += 1;
      if (task.completedAt) {
        const dayKey = formatDateKey(task.completedAt, tz);
        completedDaySet.add(dayKey);

        if (task.completedAt >= weekStart && task.completedAt < weekEnd) {
          completedThisWeek += 1;
          if (dailyMap.has(dayKey)) {
            dailyMap.set(dayKey, dailyMap.get(dayKey) + 1);
          }
        }

        if (task.dueDate) {
          completedWithDueDate += 1;
          if (task.completedAt <= task.dueDate) {
            completedOnTime += 1;
          }
        }
      }
    }
  }

  // Compute current streak in the user's IANA timezone.
  // If today has completions, count backwards from today; otherwise check from yesterday
  // so a streak isn't prematurely broken before the day ends.
  const todayKey = formatDateKey(now, tz);
  let cursor = completedDaySet.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  let currentStreak = 0;
  while (completedDaySet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  const onTimeRate =
    completedWithDueDate > 0 ? Math.round((completedOnTime / completedWithDueDate) * 100) : null;

  const weeklyChart = last7Keys.map((dateKey) => ({
    date: dateKey,
    label: formatDayLabel(dateKey),
    completed: dailyMap.get(dateKey) || 0,
  }));

  return {
    timeZone: tz,
    summary: {
      totalTasks,
      pendingCount,
      overdueCount,
      completedTotal,
      completedThisWeek,
      onTimeRate,
      completedWithDueDate,
      completedOnTime,
      currentStreak,
    },
    weeklyChart,
    priorityBreakdown,
  };
}

module.exports = { getInsights };
