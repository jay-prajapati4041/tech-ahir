const mongoose = require('mongoose');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const LedgerEntry = require('../models/LedgerEntry');
const IdempotencyRecord = require('../models/IdempotencyRecord');
const generateReference = require('../utils/generateReference');
const canonicalHash = require('../utils/canonicalHash');

async function getWallet(userId) {
  const wallet = await Wallet.findOne({ userId });
  if (!wallet) throw new AppError('Wallet not found', 404, 'WALLET_NOT_FOUND');
  return wallet;
}

async function getSummary(userId) {
  const wallet = await getWallet(userId);
  const transactions = await Transaction.find({
    $or: [{ senderUserId: userId }, { recipientUserId: userId }],
  }).select('amountMinor type status').lean();
  const fundedMinor = transactions.filter((tx) => tx.type === 'FUNDING' && tx.status === 'SUCCESS')
    .reduce((sum, tx) => sum + tx.amountMinor, 0);
  const sentMinor = transactions.filter((tx) => tx.type === 'TRANSFER' && tx.status === 'SUCCESS' && String(tx.senderUserId) === String(userId))
    .reduce((sum, tx) => sum + tx.amountMinor, 0);
  return { wallet, totals: { fundedMinor, sentMinor } };
}

async function fundWallet(userId, input, idempotencyKey) {
  if (env.nodeEnv === 'production' || !env.fundingEnabled) {
    throw new AppError('Test funding is disabled', 403, 'FUNDING_DISABLED');
  }
  if (!idempotencyKey || idempotencyKey.length < 16 || idempotencyKey.length > 200) {
    throw new AppError('A valid Idempotency-Key header is required', 400, 'IDEMPOTENCY_KEY_REQUIRED');
  }

  const payload = { amountMinor: input.amountMinor, currency: input.currency, description: input.description };
  const requestHash = canonicalHash(payload);
  const session = await mongoose.startSession();
  let snapshot;

  await session.withTransaction(async () => {
    let record = await IdempotencyRecord.findOne({ userId, key: idempotencyKey }).session(session);
    let isNewRecord = false;
    if (!record) {
      try {
        [record] = await IdempotencyRecord.create([{ userId, key: idempotencyKey, requestHash, status: 'PROCESSING' }], { session });
        isNewRecord = true;
      } catch (error) {
        if (error?.code === 11000) record = await IdempotencyRecord.findOne({ userId, key: idempotencyKey }).session(session);
        else throw error;
      }
    }
    if (record.requestHash !== requestHash) throw new AppError('Idempotency key was reused for a different request', 409, 'IDEMPOTENCY_KEY_REUSED');
    if (record.status === 'COMPLETED') {
      snapshot = record.responseSnapshot;
      return;
    }
    if (record.status === 'PROCESSING' && !isNewRecord) throw new AppError('This request is already processing', 409, 'IDEMPOTENCY_PROCESSING');

    const wallet = await Wallet.findOne({ userId, status: 'ACTIVE', currency: 'INR' }).session(session);
    if (!wallet) throw new AppError('Wallet is unavailable', 409, 'WALLET_UNAVAILABLE');

    await Wallet.updateOne(
      { _id: wallet._id, status: 'ACTIVE' },
      { $inc: { balanceMinor: input.amountMinor } },
      { session },
    );

    let clearingWallet = await Wallet.findOne({ userId: '000000000000000000000001' }).session(session);
    if (!clearingWallet) {
      [clearingWallet] = await Wallet.create([{
        userId: '000000000000000000000001',
        currency: 'INR',
        balanceMinor: 0,
        status: 'ACTIVE',
      }], { session, ordered: true });
    }

    const transaction = await Transaction.create([{
      reference: generateReference('FUND'),
      type: 'FUNDING',
      status: 'SUCCESS',
      currency: 'INR',
      amountMinor: input.amountMinor,
      recipientUserId: userId,
      description: input.description,
      idempotencyKey,
    }], { session }).then((rows) => rows[0]);

    await LedgerEntry.create([
      {
        transactionId: transaction._id,
        walletId: clearingWallet._id,
        userId,
        direction: 'DEBIT',
        amountMinor: input.amountMinor,
        currency: 'INR',
        entryType: 'FUNDING',
      },
      {
        transactionId: transaction._id,
        walletId: wallet._id,
        userId,
        direction: 'CREDIT',
        amountMinor: input.amountMinor,
        currency: 'INR',
        entryType: 'FUNDING',
      },
    ], { session, ordered: true });

    const response = {
      transaction: {
        reference: transaction.reference,
        type: transaction.type,
        status: transaction.status,
        amountMinor: transaction.amountMinor,
        currency: transaction.currency,
      },
      balanceMinor: wallet.balanceMinor + input.amountMinor,
    };
    snapshot = response;
    await IdempotencyRecord.updateOne(
      { _id: record._id },
      { $set: { status: 'COMPLETED', transactionId: transaction._id, responseSnapshot: response } },
      { session },
    );
  });
  await session.endSession();
  return snapshot;
}

module.exports = { getWallet, getSummary, fundWallet };
