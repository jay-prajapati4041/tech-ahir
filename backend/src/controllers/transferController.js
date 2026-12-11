const asyncHandler = require('../utils/asyncHandler');
const transferService = require('../services/transferService');

const create = asyncHandler(async (req, res) => {
  const result = await transferService.transfer(req.user.id, req.body, req.headers['idempotency-key']);
  res.json({ success: true, message: 'Transfer completed', data: result });
});

module.exports = { create };

