const { z } = require('zod');

const emailSchema = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .email('Enter a valid email address')
  .max(254, 'Email is too long');

const passwordSchema = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long');

const registerSchema = {
  body: z
    .object({
      name: z
        .string({ required_error: 'Name is required' })
        .trim()
        .min(2, 'Name must be at least 2 characters')
        .max(80, 'Name must be at most 80 characters'),
      email: emailSchema,
      password: passwordSchema,
    })
    .strip(),
};

const loginSchema = {
  body: z
    .object({
      email: emailSchema,
      password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
    })
    .strip(),
};

module.exports = { registerSchema, loginSchema, emailSchema, passwordSchema };
