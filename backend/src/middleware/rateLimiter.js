const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-7' });
const writeLimiter = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: 'draft-7' });
const lookupLimiter = rateLimit({ windowMs: 60 * 1000, limit: 40, standardHeaders: 'draft-7' });

module.exports = { loginLimiter, writeLimiter, lookupLimiter };

