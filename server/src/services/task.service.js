const mongoose = require('mongoose');
const Task = require('../models/Task');
const AppError = require('../utils/AppError');
const { getDayBoundsUtc, resolveTimeZone, escapeRegex } = require('../utils/time');

function ensureValidObjectId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }
}

/**
 * Enriches a serialized task with server-computed `isOverdue` and `isUpcoming`.
 * Rule: overdue = status === 'pending' && dueDate < now. Completed tasks are never overdue.
 */
function serializeTask(taskDoc, now = new Date()) {
  const obj = typeof taskDoc.toJSON === 'function' ? taskDoc.toJSON() : { ...taskDoc };
  if (!obj.id && obj._id) {
    obj.id = obj._id.toString();
    delete obj._id;
    delete obj.__v;
  }
  if (obj.owner && typeof obj.owner !== 'string') {
    obj.owner = obj.owner.toString();
  }
  const dueTime = obj.dueDate ? new Date(obj.dueDate).getTime() : null;
  const nowTime = now.getTime();
  obj.isOverdue = obj.status === 'pending' && dueTime !== null && dueTime < nowTime;
  obj.isUpcoming = obj.status === 'pending' && dueTime !== null && dueTime >= nowTime;
  return obj;
}

function buildSortStage(sortKey) {
  switch (sortKey) {
    case 'dueDate_desc':
      return { dueDate: -1, createdAt: -1 };
    case 'createdAt_desc':
      return { createdAt: -1 };
    case 'createdAt_asc':
      return { createdAt: 1 };
    case 'title_asc':
      return { title: 1 };
    case 'dueDate_asc':
    default:
      return { dueDate: 1, createdAt: -1 };
  }
}

async function listTasks(userId, query) {
  const now = new Date();
  const tz = resolveTimeZone(query.tz);
  const ownerId = new mongoose.Types.ObjectId(userId);

  const filter = { owner: ownerId };
  const andClauses = [];

  // View filters
  switch (query.view) {
    case 'pending':
      filter.status = 'pending';
      break;
    case 'completed':
      filter.status = 'completed';
      break;
    case 'overdue':
      // Completed tasks are never overdue
      filter.status = 'pending';
      andClauses.push({ dueDate: { $ne: null, $lt: now } });
      break;
    case 'upcoming':
      filter.status = 'pending';
      andClauses.push({ dueDate: { $ne: null, $gte: now } });
      break;
    case 'today': {
      if (query.dueFrom && query.dueTo) {
        andClauses.push({ dueDate: { $gte: query.dueFrom, $lt: query.dueTo } });
      } else {
        const { start, end } = getDayBoundsUtc(now, tz);
        andClauses.push({ dueDate: { $gte: start, $lt: end } });
      }
      break;
    }
    case 'all':
    default:
      break;
  }

  // Explicit filters
  if (query.status) {
    filter.status = query.status;
  }
  if (query.priority) {
    filter.priority = query.priority;
  }
  if (query.dueFrom || query.dueTo) {
    if (query.view !== 'today') {
      const range = {};
      if (query.dueFrom) range.$gte = query.dueFrom;
      if (query.dueTo) range.$lte = query.dueTo;
      andClauses.push({ dueDate: range });
    }
  }

  // Owner-scoped escaped regex search for partial matches
  if (query.search) {
    const safeRegex = new RegExp(escapeRegex(query.search), 'i');
    andClauses.push({
      $or: [{ title: safeRegex }, { description: safeRegex }],
    });
  }

  if (andClauses.length > 0) {
    filter.$and = andClauses;
  }

  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;

  const isPrioritySort = query.sort === 'priority_desc' || query.sort === 'priority_asc';
  const isDueDateAsc = !query.sort || query.sort === 'dueDate_asc';

  let tasks;
  let total;

  if (isPrioritySort || isDueDateAsc) {
    const pipeline = [{ $match: filter }];

    if (isPrioritySort) {
      const dir = query.sort === 'priority_desc' ? -1 : 1;
      pipeline.push({
        $addFields: {
          priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', 'high'] }, then: 3 },
                { case: { $eq: ['$priority', 'medium'] }, then: 2 },
                { case: { $eq: ['$priority', 'low'] }, then: 1 },
              ],
              default: 0,
            },
          },
        },
      });
      pipeline.push({ $sort: { priorityRank: dir, dueDate: 1, createdAt: -1 } });
    } else {
      // Show pending tasks first, and push tasks with null dueDate to the bottom
      pipeline.push({
        $addFields: {
          statusRank: { $cond: [{ $eq: ['$status', 'pending'] }, 0, 1] },
          hasDueDate: { $cond: [{ $ifNull: ['$dueDate', false] }, 0, 1] },
        },
      });
      pipeline.push({ $sort: { statusRank: 1, hasDueDate: 1, dueDate: 1, createdAt: -1 } });
    }

    pipeline.push({
      $facet: {
        items: [{ $skip: skip }, { $limit: limit }],
        count: [{ $count: 'total' }],
      },
    });

    const [result] = await Task.aggregate(pipeline);
    tasks = result.items.map((doc) => serializeTask(doc, now));
    total = result.count[0]?.total || 0;
  } else {
    const [docs, count] = await Promise.all([
      Task.find(filter).sort(buildSortStage(query.sort)).skip(skip).limit(limit),
      Task.countDocuments(filter),
    ]);
    tasks = docs.map((doc) => serializeTask(doc, now));
    total = count;
  }

  // Also return quick owner-scoped summary counts for sidebar badges
  const [countsAgg] = await Task.aggregate([
    { $match: { owner: ownerId } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
        overdue: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$status', 'pending'] },
                  { $ne: ['$dueDate', null] },
                  { $lt: ['$dueDate', now] },
                ],
              },
              1,
              0,
            ],
          },
        },
        upcoming: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$status', 'pending'] },
                  { $ne: ['$dueDate', null] },
                  { $gte: ['$dueDate', now] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  const counts = countsAgg
    ? {
        total: countsAgg.total,
        pending: countsAgg.pending,
        completed: countsAgg.completed,
        overdue: countsAgg.overdue,
        upcoming: countsAgg.upcoming,
      }
    : { total: 0, pending: 0, completed: 0, overdue: 0, upcoming: 0 };

  return {
    tasks,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    counts,
    serverTime: now.toISOString(),
  };
}

async function createTask(userId, data) {
  // Always set owner from authenticated session, never from request body
  const task = await Task.create({
    owner: userId,
    title: data.title,
    description: data.description || '',
    priority: data.priority || 'medium',
    dueDate: data.dueDate ?? null,
    status: 'pending',
    completedAt: null,
  });

  return serializeTask(task);
}

async function getTaskById(userId, taskId) {
  ensureValidObjectId(taskId);
  const task = await Task.findOne({ _id: taskId, owner: userId });
  if (!task) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }
  return serializeTask(task);
}

async function updateTask(userId, taskId, updates) {
  ensureValidObjectId(taskId);
  const task = await Task.findOne({ _id: taskId, owner: userId });
  if (!task) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  if (updates.title !== undefined) task.title = updates.title;
  if (updates.description !== undefined) task.description = updates.description;
  if (updates.priority !== undefined) task.priority = updates.priority;
  if (updates.dueDate !== undefined) task.dueDate = updates.dueDate;
  if (updates.status !== undefined && updates.status !== task.status) {
    task.status = updates.status;
    task.completedAt = updates.status === 'completed' ? new Date() : null;
  }

  await task.save();
  return serializeTask(task);
}

async function toggleTask(userId, taskId) {
  ensureValidObjectId(taskId);
  const task = await Task.findOne({ _id: taskId, owner: userId });
  if (!task) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }

  if (task.status === 'pending') {
    task.status = 'completed';
    task.completedAt = new Date();
  } else {
    task.status = 'pending';
    task.completedAt = null;
  }

  await task.save();
  return serializeTask(task);
}

async function deleteTask(userId, taskId) {
  ensureValidObjectId(taskId);
  const task = await Task.findOneAndDelete({ _id: taskId, owner: userId });
  if (!task) {
    throw new AppError(404, 'Task not found', 'TASK_NOT_FOUND');
  }
  return { id: task._id.toString(), deleted: true };
}

module.exports = {
  listTasks,
  createTask,
  getTaskById,
  updateTask,
  toggleTask,
  deleteTask,
  serializeTask,
};
