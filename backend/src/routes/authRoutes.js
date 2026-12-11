const express = require('express');
const validate = require('../middleware/validateRequest');
const authenticate = require('../middleware/authenticate');
const { registerSchema, loginSchema } = require('../validators/authValidators');
const { loginLimiter } = require('../middleware/rateLimiter');
const controller = require('../controllers/authController');

const router = express.Router();
router.post('/register', loginLimiter, validate(registerSchema), controller.register);
router.post('/login', loginLimiter, validate(loginSchema), controller.login);
router.post('/logout', authenticate, controller.logout);
router.get('/me', authenticate, controller.me);

module.exports = router;
