const { z } = require('zod');
const env = require('../config/env');

const fundingSchema = z.object({
  amountMinor: z.number().int().positive().safe().max(env.maxFundingMinor),
  currency: z.literal('INR'),
  description: z.string().trim().max(280).optional().default('Test wallet funding'),
});

module.exports = { fundingSchema };

