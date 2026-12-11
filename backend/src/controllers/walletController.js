const asyncHandler = require('../utils/asyncHandler');
const walletService = require('../services/walletService');

const getWallet = asyncHandler(async (req, res) => {
  const wallet = await walletService.getWallet(req.user.id);
  res.json({
    success: true,
    message: 'Wallet retrieved',
    data: { wallet: { id: wallet.id, currency: wallet.currency, balanceMinor: wallet.balanceMinor, status: wallet.status } },
  });
});

const getSummary = asyncHandler(async (req, res) => {
  const summary = await walletService.getSummary(req.user.id);
  res.json({
    success: true,
    message: 'Wallet summary retrieved',
    data: {
      wallet: { id: summary.wallet.id, currency: summary.wallet.currency, balanceMinor: summary.wallet.balanceMinor, status: summary.wallet.status },
      totals: summary.totals,
    },
  });
});

const fund = asyncHandler(async (req, res) => {
  const result = await walletService.fundWallet(req.user.id, req.body, req.headers['idempotency-key']);
  res.status(200).json({ success: true, message: 'Test funds added', data: result });
});

module.exports = { getWallet, getSummary, fund };

