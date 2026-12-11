const dotenv = require('dotenv');

dotenv.config();

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongoUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/digital_wallet'),
  jwtSecret: required('JWT_SECRET', 'development_only_change_before_production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  cookieName: process.env.COOKIE_NAME || 'wallet_token',
  fundingEnabled: process.env.FUNDING_ENABLED !== 'false',
  maxFundingMinor: Number(process.env.MAX_FUNDING_MINOR || 1000000),
  maxTransferMinor: Number(process.env.MAX_TRANSFER_MINOR || 1000000),
};

if (env.nodeEnv === 'production' && env.jwtSecret.startsWith('development_only')) {
  throw new Error('A production JWT_SECRET is required');
}

module.exports = env;

