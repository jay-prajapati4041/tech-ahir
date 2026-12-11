const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  reference: { type: String, required: true, unique: true },
  type: { type: String, enum: ['FUNDING', 'TRANSFER'], required: true },
  status: { type: String, enum: ['SUCCESS', 'FAILED', 'PENDING'], default: 'SUCCESS' },
  currency: { type: String, default: 'INR', uppercase: true },
  amountMinor: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  senderUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  recipientUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, maxlength: 280, default: '' },
  idempotencyKey: { type: String, required: true, maxlength: 200 },
  failureCode: { type: String, default: null },
}, { timestamps: true });

transactionSchema.index({ senderUserId: 1, createdAt: -1 });
transactionSchema.index({ recipientUserId: 1, createdAt: -1 });
module.exports = mongoose.model('Transaction', transactionSchema);

