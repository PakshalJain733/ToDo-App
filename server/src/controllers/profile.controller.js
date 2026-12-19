const asyncHandler = require('../utils/asyncHandler');
const profileService = require('../services/profile.service');

const getProfile = asyncHandler(async (req, res) => {
  const user = await profileService.getProfile(req.user.id);
  res.status(200).json({ user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await profileService.updateProfile(req.user.id, req.body);
  res.status(200).json({ user });
});

const changePassword = asyncHandler(async (req, res) => {
  const result = await profileService.changePassword(req.user.id, req.body);
  res.status(200).json(result);
});

module.exports = { getProfile, updateProfile, changePassword };
