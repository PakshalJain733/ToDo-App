const mongoose = require('mongoose');
const FocusSession = require('../models/FocusSession');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const { formatDateKey, getRecentDayWindow, resolveTimeZone } = require('../utils/time');

function ensureValidObjectId(id, message = 'Focus session not found') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(404, message, 'NOT_FOUND');
  }
}

async function createSession(userId, data) {
  let taskRef = null;
  let resolvedTitle = data.taskTitle || '';

  if (data.taskId) {
    ensureValidObjectId(data.taskId, 'Task not found');
    const task = await Task.findOne({ _id: data.taskId, owner: userId }).select('title');
    if (!task) {
      // Return 404 (never 403) if task doesn't exist or belongs to another user
      throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
    }
    taskRef = task._id;
    if (!resolvedTitle) resolvedTitle = task.title;
  }

  // Always set owner from authenticated session, never from request body
  const session = await FocusSession.create({
    owner: userId,
    task: taskRef,
    taskTitle: resolvedTitle,
    durationMinutes: data.durationMinutes,
    completedAt: new Date(),
  });

  return session.toJSON();
}

async function getSummary(userId, { tz: rawTz, days = 28 }) {
  const now = new Date();
  const tz = resolveTimeZone(rawTz);
  const ownerId = new mongoose.Types.ObjectId(userId);
  const { keys, start, end } = getRecentDayWindow(days, now, tz);
  const { keys: weekKeys } = getRecentDayWindow(7, now, tz);
  const weekSet = new Set(weekKeys);
  const todayKey = keys[keys.length - 1];

  const sessions = await FocusSession.find({
    owner: ownerId,
    completedAt: { $gte: start, $lt: end },
  })
    .select('durationMinutes completedAt')
    .lean();

  const dailyMap = new Map(keys.map((k) => [k, { date: k, minutes: 0, sessions: 0 }]));
  let totalMinutesThisWeek = 0;
  let todayMinutes = 0;
  let totalSessionsThisWeek = 0;

  for (const s of sessions) {
    const key = formatDateKey(s.completedAt, tz);
    if (dailyMap.has(key)) {
      const bucket = dailyMap.get(key);
      bucket.minutes += s.durationMinutes;
      bucket.sessions += 1;
    }
    if (weekSet.has(key)) {
      totalMinutesThisWeek += s.durationMinutes;
      totalSessionsThisWeek += 1;
    }
    if (key === todayKey) {
      todayMinutes += s.durationMinutes;
    }
  }

  return {
    timeZone: tz,
    summary: {
      todayMinutes,
      totalMinutesThisWeek,
      totalSessionsThisWeek,
    },
    daily: keys.map((k) => dailyMap.get(k)),
  };
}

async function deleteSession(userId, sessionId) {
  ensureValidObjectId(sessionId);
  const deleted = await FocusSession.findOneAndDelete({ _id: sessionId, owner: userId });
  if (!deleted) {
    throw new AppError(404, 'Focus session not found', 'NOT_FOUND');
  }
  return { id: deleted._id.toString(), deleted: true };
}

module.exports = { createSession, getSummary, deleteSession };
