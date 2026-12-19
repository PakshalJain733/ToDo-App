const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { SALT_ROUNDS } = require('./auth.service');

async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(404, 'User not found', 'NOT_FOUND');
  }
  return user.toJSON();
}

async function updateProfile(userId, updates) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(404, 'User not found', 'NOT_FOUND');
  }

  if (updates.email !== undefined) {
    const normalizedEmail = updates.email.trim().toLowerCase();
    if (normalizedEmail !== user.email) {
      const existing = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: userId },
      });
      if (existing) {
        throw new AppError(409, 'An account with this email already exists', 'EMAIL_TAKEN');
      }
      user.email = normalizedEmail;
    }
  }

  if (updates.name !== undefined) {
    user.name = updates.name.trim();
  }

  await user.save();
  return user.toJSON();
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new AppError(404, 'User not found', 'NOT_FOUND');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new AppError(400, 'Current password is incorrect', 'INVALID_CURRENT_PASSWORD');
  }

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();

  return { message: 'Password updated successfully' };
}

module.exports = { getProfile, updateProfile, changePassword };
