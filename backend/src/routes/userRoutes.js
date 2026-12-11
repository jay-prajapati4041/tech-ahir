const express = require('express');
const authenticate = require('../middleware/authenticate');
const { lookupLimiter } = require('../middleware/rateLimiter');
const controller = require('../controllers/userController');

const router = express.Router();
router.use(authenticate);
router.get('/lookup', lookupLimiter, controller.lookup);

module.exports = router;
