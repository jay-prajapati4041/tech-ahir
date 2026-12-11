const mongoose = require('mongoose');

const ledgerSchema = new mongoose.Schema({
  transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', required: true },
  walletId: { type: mongoose.Schema.Types.ObjectId, ref: 'Wallet', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  direction: { type: String, enum: ['DEBIT', 'CREDIT'], required: true },
  amountMinor: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  currency: { type: String, required: true, uppercase: true },
  entryType: { type: String, enum: ['TRANSFER', 'FUNDING'], required: true },
  createdAt: { type: Date, default: Date.now, immutable: true },
}, { timestamps: false, strict: true });

ledgerSchema.index({ transactionId: 1 });
ledgerSchema.index({ walletId: 1, createdAt: -1 });

module.exports = mongoose.model('LedgerEntry', ledgerSchema);

