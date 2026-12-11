const express = require('express');
const authenticate = require('../middleware/authenticate');
const controller = require('../controllers/transactionController');

const router = express.Router();
router.use(authenticate);
router.get('/', controller.list);
router.get('/:reference', controller.detail);

module.exports = router;

