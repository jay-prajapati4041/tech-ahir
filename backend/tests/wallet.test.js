const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

let replset;
let app;
let User;
let Wallet;
let Transaction;
let LedgerEntry;

beforeAll(async () => {
  replset = await MongoMemoryReplSet.create({
    replSet: { name: 'rs0', count: 1 },
  });
  await replset.waitUntilRunning();
  await mongoose.connect(replset.getUri('digital_wallet'));
  process.env.NODE_ENV = 'test';
  process.env.CLIENT_ORIGIN = 'http://localhost:5173';
  app = require('../src/app');
  User = require('../src/models/User');
  Wallet = require('../src/models/Wallet');
  Transaction = require('../src/models/Transaction');
  LedgerEntry = require('../src/models/LedgerEntry');
});

afterAll(async () => {
  await mongoose.disconnect();
  if (replset) await replset.stop();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Wallet.deleteMany({}),
    Transaction.deleteMany({}),
    LedgerEntry.deleteMany({}),
  ]);
});

async function register(name, email) {
  const agent = request.agent(app);
  const response = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  expect(response.status).toBe(201);
  return agent;
}

describe('digital wallet core', () => {
  it('registers one user and exactly one zero-balance wallet', async () => {
    const agent = await register('Alice User', 'alice@example.com');

    const walletResponse = await agent.get('/api/wallet');
    expect(walletResponse.status).toBe(200);
    expect(walletResponse.body.data.wallet.balanceMinor).toBe(0);
    expect(await Wallet.countDocuments()).toBe(1);
  });

  it('rejects protected routes without authentication', async () => {
    const response = await request(app).get('/api/wallet');
    expect(response.status).toBe(401);
  });

  it('funds once with the same idempotency key', async () => {
    const agent = await register('Bob User', 'bob@example.com');
    const payload = { amountMinor: 5000, currency: 'INR', description: 'Test wallet funding' };
    const headers = { 'Idempotency-Key': 'funding-key-123456789' };

    const first = await agent.post('/api/wallet/fund').set(headers).send(payload);
    const retry = await agent.post('/api/wallet/fund').set(headers).send(payload);

    expect(first.status).toBe(200);
    expect(retry.status).toBe(200);
    expect(first.body.data.transaction.reference).toBe(retry.body.data.transaction.reference);
    expect((await agent.get('/api/wallet')).body.data.wallet.balanceMinor).toBe(5000);
  });

  it('transfers atomically and rejects duplicate retry ledger entries', async () => {
    const alice = await register('Alice User', 'alice@example.com');
    const bob = await register('Bob User', 'bob@example.com');

    await alice.post('/api/wallet/fund')
      .set('Idempotency-Key', 'alice-funding-123456789')
      .send({ amountMinor: 10000, currency: 'INR', description: 'Test wallet funding' });

    const payload = { recipient: 'bob@example.com', amountMinor: 3000, currency: 'INR', description: 'Dinner' };
    const headers = { 'Idempotency-Key': 'transfer-key-123456789' };
    const first = await alice.post('/api/transfers').set(headers).send(payload);
    const retry = await alice.post('/api/transfers').set(headers).send(payload);

    expect(first.status).toBe(200);
    expect(retry.status).toBe(200);
    expect(first.body.data.transaction.reference).toBe(retry.body.data.transaction.reference);
    expect((await alice.get('/api/wallet')).body.data.wallet.balanceMinor).toBe(7000);
    expect((await bob.get('/api/wallet')).body.data.wallet.balanceMinor).toBe(3000);
    expect(await LedgerEntry.countDocuments({ entryType: 'TRANSFER' })).toBe(2);
  });

  it('rejects insufficient funds and reuse of a key with another payload', async () => {
    const alice = await register('Alice User', 'alice@example.com');
    await alice.post('/api/wallet/fund')
      .set('Idempotency-Key', 'funding-key-987654321')
      .send({ amountMinor: 1000, currency: 'INR', description: 'Test wallet funding' });
    await register('Bob User', 'bob@example.com');

    const insufficient = await alice.post('/api/transfers')
      .set('Idempotency-Key', 'insufficient-key-123456789')
      .send({ recipient: 'bob@example.com', amountMinor: 2000, currency: 'INR' });
    expect(insufficient.status).toBe(409);
    expect(insufficient.body.code).toBe('INSUFFICIENT_FUNDS');

    const key = 'successful-key-123456789';
    await alice.post('/api/transfers').set('Idempotency-Key', key).send({
      recipient: 'bob@example.com', amountMinor: 500, currency: 'INR',
    });
    const different = await alice.post('/api/transfers').set('Idempotency-Key', key).send({
      recipient: 'bob@example.com', amountMinor: 501, currency: 'INR',
    });
    expect(different.status).toBe(409);
    expect(different.body.code).toBe('IDEMPOTENCY_KEY_REUSED');
  });
});
