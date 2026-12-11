const asyncHandler = require('../utils/asyncHandler');
const transactionService = require('../services/transactionService');

const list = asyncHandler(async (req, res) => {
  const result = await transactionService.listTransactions(req.user.id, req.query);
  res.json({ success: true, message: 'Transactions retrieved', data: result });
});

const detail = asyncHandler(async (req, res) => {
  const result = await transactionService.getTransaction(req.user.id, req.params.reference);
  res.json({ success: true, message: 'Transaction retrieved', data: result });
});

module.exports = { list, detail };

