const mongoose = require('mongoose');
const AppError = require('../utils/AppError');
const Transaction = require('../models/Transaction');
const LedgerEntry = require('../models/LedgerEntry');

async function listTransactions(userId, filters) {
  const page = filters.page || 1;
  const limit = Math.min(filters.limit || 20, 100);
  const query = { $or: [{ senderUserId: userId }, { recipientUserId: userId }] };
  if (filters.type) query.type = filters.type;
  if (filters.status) query.status = filters.status;
  if (filters.from || filters.to) query.createdAt = {};
  if (filters.from) query.createdAt.$gte = new Date(filters.from);
  if (filters.to) query.createdAt.$lte = new Date(filters.to);

  const [items, total] = await Promise.all([
    Transaction.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)
      .populate('senderUserId', 'name email').populate('recipientUserId', 'name email').lean(),
    Transaction.countDocuments(query),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

async function getTransaction(userId, reference) {
  const transaction = await Transaction.findOne({ reference })
    .populate('senderUserId', 'name email').populate('recipientUserId', 'name email');
  if (!transaction) throw new AppError('Transaction not found', 404, 'TRANSACTION_NOT_FOUND');
  const participant = String(transaction.senderUserId?._id || '') === String(userId)
    || String(transaction.recipientUserId?._id || '') === String(userId);
  if (!participant) throw new AppError('Transaction not found', 404, 'TRANSACTION_NOT_FOUND');

  const ledger = await LedgerEntry.find({ transactionId: transaction._id })
    .select('direction amountMinor currency entryType createdAt').lean();
  return { transaction, ledger };
}

module.exports = { listTransactions, getTransaction };
