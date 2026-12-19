const asyncHandler = require('../utils/asyncHandler');
const taskService = require('../services/task.service');

const listTasks = asyncHandler(async (req, res) => {
  const result = await taskService.listTasks(req.user.id, req.query);
  res.status(200).json(result);
});

const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.user.id, req.body);
  res.status(201).json({ task });
});

const getTask = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.user.id, req.params.id);
  res.status(200).json({ task });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await taskService.updateTask(req.user.id, req.params.id, req.body);
  res.status(200).json({ task });
});

const toggleTask = asyncHandler(async (req, res) => {
  const task = await taskService.toggleTask(req.user.id, req.params.id);
  res.status(200).json({ task });
});

const deleteTask = asyncHandler(async (req, res) => {
  const result = await taskService.deleteTask(req.user.id, req.params.id);
  res.status(200).json(result);
});

module.exports = { listTasks, createTask, getTask, updateTask, toggleTask, deleteTask };
