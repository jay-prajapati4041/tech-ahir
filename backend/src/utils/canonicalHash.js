const crypto = require('crypto');

function canonicalHash(payload) {
  const normalized = Object.keys(payload).sort().reduce((result, key) => {
    result[key] = payload[key];
    return result;
  }, {});
  return crypto.createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
}

module.exports = canonicalHash;

