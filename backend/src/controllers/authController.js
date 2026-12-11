const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');
const authService = require('../services/authService');

function setCookie(res, token) {
  res.cookie(env.cookieName, token, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.nodeEnv === 'production' ? 'strict' : 'lax',
    maxAge: 24 * 60 * 60 * 1000,
  });
}

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  setCookie(res, result.token);
  res.status(201).json({ success: true, message: 'Registration completed', data: { user: result.user } });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  setCookie(res, result.token);
  res.json({ success: true, message: 'Login completed', data: { user: result.user } });
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie(env.cookieName);
  res.json({ success: true, message: 'Logged out', data: null });
});

const me = asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Profile retrieved', data: { user: authService.publicUser(req.user) } });
});

module.exports = { register, login, logout, me };

