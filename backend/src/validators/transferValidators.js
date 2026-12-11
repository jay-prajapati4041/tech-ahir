const { z } = require('zod');
const env = require('../config/env');

const transferSchema = z.object({
  recipient: z.string().trim().min(3).max(254),
  amountMinor: z.number().int().positive().safe().max(env.maxTransferMinor),
  currency: z.literal('INR'),
  description: z.string().trim().max(280).optional().default(''),
});

module.exports = { transferSchema };

