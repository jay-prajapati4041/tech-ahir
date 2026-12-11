const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const User = require('../models/User');

module.exports = async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[env.cookieName];
    if (!token) throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub).select('+passwordHash');
    if (!user || user.status !== 'ACTIVE') throw new AppError('Authentication required', 401, 'UNAUTHENTICATED');
    req.user = user;
    next();
  } catch (error) {
    if (error instanceof AppError) return next(error);
    next(new AppError('Authentication required', 401, 'UNAUTHENTICATED'));
  }
};

