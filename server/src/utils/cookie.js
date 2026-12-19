const env = require('../config/env');

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function parseExpiryToMs(expiresIn) {
  if (typeof expiresIn === 'number') return expiresIn * 1000;
  const match = String(expiresIn).match(/^(\d+)([smhd])$/);
  if (!match) return SEVEN_DAYS_MS;
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60 * 1000, h: 3600 * 1000, d: 86400 * 1000 };
  return value * multipliers[unit];
}

function getAuthCookieOptions() {
  return {
    httpOnly: true,
    sameSite: env.COOKIE_SAMESITE,
    secure: env.COOKIE_SECURE,
    path: '/',
    maxAge: parseExpiryToMs(env.JWT_EXPIRES_IN),
  };
}

function getClearCookieOptions() {
  return {
    httpOnly: true,
    sameSite: env.COOKIE_SAMESITE,
    secure: env.COOKIE_SECURE,
    path: '/',
  };
}

function setAuthCookie(res, token) {
  res.cookie(env.COOKIE_NAME, token, getAuthCookieOptions());
}

function clearAuthCookie(res) {
  res.clearCookie(env.COOKIE_NAME, getClearCookieOptions());
}

module.exports = {
  getAuthCookieOptions,
  getClearCookieOptions,
  setAuthCookie,
  clearAuthCookie,
};
