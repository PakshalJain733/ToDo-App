const asyncHandler = require('../utils/asyncHandler');
const focusSessionService = require('../services/focusSession.service');

const createSession = asyncHandler(async (req, res) => {
  const session = await focusSessionService.createSession(req.user.id, req.body);
  res.status(201).json({ session });
});

const getSummary = asyncHandler(async (req, res) => {
  const result = await focusSessionService.getSummary(req.user.id, req.query);
  res.status(200).json(result);
});

const deleteSession = asyncHandler(async (req, res) => {
  const result = await focusSessionService.deleteSession(req.user.id, req.params.id);
  res.status(200).json(result);
});

module.exports = { createSession, getSummary, deleteSession };
