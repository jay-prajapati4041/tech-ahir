const express = require('express');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validateRequest');
const { fundingSchema } = require('../validators/walletValidators');
const { writeLimiter } = require('../middleware/rateLimiter');
const controller = require('../controllers/walletController');

const router = express.Router();
router.use(authenticate);
router.get('/', controller.getWallet);
router.get('/summary', controller.getSummary);
router.post('/fund', writeLimiter, validate(fundingSchema), controller.fund);

module.exports = router;

