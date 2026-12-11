const express = require('express');
const authenticate = require('../middleware/authenticate');
const validate = require('../middleware/validateRequest');
const { transferSchema } = require('../validators/transferValidators');
const { writeLimiter } = require('../middleware/rateLimiter');
const controller = require('../controllers/transferController');

const router = express.Router();
router.use(authenticate);
router.post('/', writeLimiter, validate(transferSchema), controller.create);

module.exports = router;

