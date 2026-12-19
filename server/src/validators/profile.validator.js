const { z } = require('zod');
const { emailSchema, passwordSchema } = require('./auth.validator');

const updateProfileSchema = {
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, 'Name must be at least 2 characters')
        .max(80, 'Name must be at most 80 characters')
        .optional(),
      email: emailSchema.optional(),
    })
    .strip()
    .refine((data) => data.name !== undefined || data.email !== undefined, {
      message: 'Provide at least a name or email to update',
    }),
};

const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z
        .string({ required_error: 'Current password is required' })
        .min(1, 'Current password is required'),
      newPassword: passwordSchema,
    })
    .strip()
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: 'New password must be different from current password',
      path: ['newPassword'],
    }),
};

module.exports = { updateProfileSchema, changePasswordSchema };
