const mongoose = require('mongoose');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const LedgerEntry = require('../models/LedgerEntry');
const IdempotencyRecord = require('../models/IdempotencyRecord');
const generateReference = require('../utils/generateReference');
const canonicalHash = require('../utils/canonicalHash');

async function normalizeRecipient(recipient) {
  const normalized = recipient.trim().toLowerCase();
  if (normalized.includes('@')) return User.findOne({ email: normalized, status: 'ACTIVE' });
  const phone = normalized.replace(/[^\d+]/g, '');
  return User.findOne({ phone, status: 'ACTIVE' });
}

async function transfer(senderId, input, idempotencyKey) {
  if (!idempotencyKey || idempotencyKey.length < 16 || idempotencyKey.length > 200) {
    throw new AppError('A valid Idempotency-Key header is required', 400, 'IDEMPOTENCY_KEY_REQUIRED');
  }
  const recipientIdentifier = input.recipient.trim().toLowerCase();
  const payload = {
    recipient: recipientIdentifier,
    amountMinor: input.amountMinor,
    currency: input.currency,
    description: input.description,
  };
  const requestHash = canonicalHash(payload);
  const session = await mongoose.startSession();
  let snapshot;

  await session.withTransaction(async () => {
    let record = await IdempotencyRecord.findOne({ userId: senderId, key: idempotencyKey }).session(session);
    let isNewRecord = false;
    if (!record) {
      try {
        [record] = await IdempotencyRecord.create([{
          userId: senderId,
          key: idempotencyKey,
          requestHash,
          status: 'PROCESSING',
        }], { session });
        isNewRecord = true;
      } catch (error) {
        if (error?.code === 11000) {
          record = await IdempotencyRecord.findOne({ userId: senderId, key: idempotencyKey }).session(session);
        } else throw error;
      }
    }

    if (record.requestHash !== requestHash) {
      throw new AppError('Idempotency key was reused for a different request', 409, 'IDEMPOTENCY_KEY_REUSED');
    }
    if (record.status === 'COMPLETED') {
      const original = await Transaction.findById(record.transactionId).session(session);
      snapshot = record.responseSnapshot || {
        transaction: {
          reference: original?.reference,
          type: original?.type,
          status: original?.status,
          amountMinor: original?.amountMinor,
          currency: original?.currency,
        },
      };
      return;
    }
    if (record.status === 'PROCESSING' && !isNewRecord) {
      throw new AppError('This request is already processing', 409, 'IDEMPOTENCY_PROCESSING');
    }

    const recipient = recipientIdentifier.includes('@')
      ? await User.findOne({ email: recipientIdentifier, status: 'ACTIVE' }).session(session)
      : await User.findOne({ phone: recipientIdentifier.replace(/[^\d+]/g, ''), status: 'ACTIVE' }).session(session);
    if (!recipient) throw new AppError('Recipient was not found', 404, 'RECIPIENT_NOT_FOUND');
    if (String(recipient._id) === String(senderId)) throw new AppError('You cannot transfer to yourself', 400, 'SELF_TRANSFER');

    const senderWallet = await Wallet.findOne({ userId: senderId }).session(session);
    const recipientWallet = await Wallet.findOne({ userId: recipient._id }).session(session);
    if (!senderWallet || !recipientWallet) throw new AppError('Wallet is unavailable', 409, 'WALLET_UNAVAILABLE');
    if (senderWallet.status !== 'ACTIVE' || recipientWallet.status !== 'ACTIVE') {
      throw new AppError('A wallet is frozen or closed', 409, 'WALLET_UNAVAILABLE');
    }
    if (senderWallet.currency !== 'INR' || recipientWallet.currency !== 'INR' || input.currency !== 'INR') {
      throw new AppError('Currency mismatch', 409, 'CURRENCY_MISMATCH');
    }
    if (!Number.isSafeInteger(input.amountMinor) || input.amountMinor <= 0 || input.amountMinor > env.maxTransferMinor) {
      throw new AppError('Invalid transfer amount', 400, 'INVALID_AMOUNT');
    }

    const debit = await Wallet.updateOne(
      { _id: senderWallet._id, status: 'ACTIVE', currency: 'INR', balanceMinor: { $gte: input.amountMinor } },
      { $inc: { balanceMinor: -input.amountMinor }, $set: { version: (senderWallet.version || 0) + 1 } },
      { session },
    );
    if (debit.modifiedCount !== 1) {
      throw new AppError('Insufficient funds or unavailable wallet', 409, 'INSUFFICIENT_FUNDS');
    }

    await Wallet.updateOne(
      { _id: recipientWallet._id, status: 'ACTIVE', currency: 'INR' },
      { $inc: { balanceMinor: input.amountMinor }, $set: { version: (recipientWallet.version || 0) + 1 } },
      { session },
    );

    const [transaction] = await Transaction.create([{
      reference: generateReference('TXN'),
      type: 'TRANSFER',
      status: 'SUCCESS',
      currency: 'INR',
      amountMinor: input.amountMinor,
      senderUserId: senderId,
      recipientUserId: recipient._id,
      description: input.description,
      idempotencyKey,
    }], { session });

    await LedgerEntry.create([
      {
        transactionId: transaction._id,
        walletId: senderWallet._id,
        userId: senderId,
        direction: 'DEBIT',
        amountMinor: input.amountMinor,
        currency: 'INR',
        entryType: 'TRANSFER',
      },
      {
        transactionId: transaction._id,
        walletId: recipientWallet._id,
        userId: recipient._id,
        direction: 'CREDIT',
        amountMinor: input.amountMinor,
        currency: 'INR',
        entryType: 'TRANSFER',
      },
    ], { session, ordered: true });

    snapshot = {
      transaction: {
        reference: transaction.reference,
        type: transaction.type,
        status: transaction.status,
        amountMinor: transaction.amountMinor,
        currency: transaction.currency,
        recipient: { id: recipient.id, name: recipient.name, email: recipient.email },
      },
    };
    await IdempotencyRecord.updateOne(
      { _id: record._id },
      { $set: { status: 'COMPLETED', transactionId: transaction._id, responseSnapshot: snapshot } },
      { session },
    );
  });
  await session.endSession();
  return snapshot;
}

module.exports = { transfer };
