const mongoose = require('mongoose');

const recordSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  key: { type: String, required: true, maxlength: 200 },
  requestHash: { type: String, required: true, maxlength: 64 },
  status: { type: String, enum: ['PROCESSING', 'COMPLETED'], default: 'PROCESSING' },
  transactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
  responseSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
}, { timestamps: true });

recordSchema.index({ userId: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('IdempotencyRecord', recordSchema);
