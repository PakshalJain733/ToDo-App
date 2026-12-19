const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies ? req.cookies[env.COOKIE_NAME] : null;
  if (!token) {
    throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new AppError(401, 'Invalid or expired session', 'UNAUTHORIZED');
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError(401, 'Invalid or expired session', 'UNAUTHORIZED');
  }

  req.user = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
  next();
});

module.exports = { requireAuth };
