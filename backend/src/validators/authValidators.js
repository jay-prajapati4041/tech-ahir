const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase().max(254),
  phone: z.string().trim().optional().or(z.literal('')).transform((v) => v || undefined),
  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase().max(254),
  password: z.string().min(1).max(72),
});

module.exports = { registerSchema, loginSchema };

