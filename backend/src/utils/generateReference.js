const crypto = require('crypto');

module.exports = function generateReference(prefix = 'TXN') {
  return `${prefix}_${crypto.randomBytes(12).toString('hex').toUpperCase()}`;
};

