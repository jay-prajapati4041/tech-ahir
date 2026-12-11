const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const User = require('../models/User');
const Wallet = require('../models/Wallet');

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, status: user.status };
}

function issueToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

async function register(input) {
  const existing = await User.findOne({ email: input.email });
  if (existing) throw new AppError('Email is already registered', 409, 'EMAIL_EXISTS');

  const passwordHash = await bcrypt.hash(input.password, 12);
  const session = await mongoose.startSession();
  let user;
  let wallet;

  await session.withTransaction(async () => {
    [user] = await User.create([{ ...input, passwordHash }], { session });
    [wallet] = await Wallet.create([{
      userId: user._id,
      currency: 'INR',
      balanceMinor: 0,
      status: 'ACTIVE',
    }], { session });
  });
  await session.endSession();

  if (!user || !wallet) throw new AppError('Registration could not be completed', 500, 'REGISTRATION_FAILED');
  return { user: publicUser(user), token: issueToken(user) };
}

async function login(input) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  if (!user) throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  if (user.status !== 'ACTIVE') throw new AppError('Account is suspended', 403, 'ACCOUNT_SUSPENDED');
  return { user: publicUser(user), token: issueToken(user) };
}

module.exports = { register, login, publicUser };

