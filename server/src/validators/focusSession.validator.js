const { z } = require('zod');
const { isValidTimeZone } = require('../utils/time');

const optionalTimeZone = z.preprocess(
  (val) => (val === undefined || val === null || val === '' ? undefined : String(val)),
  z
    .string()
    .refine((tz) => isValidTimeZone(tz), 'Invalid IANA timezone')
    .optional()
);

const createFocusSessionSchema = {
  body: z
    .object({
      taskId: z
        .string()
        .trim()
        .max(64)
        .optional()
        .nullable()
        .transform((v) => (v === '' ? null : v ?? null)),
      taskTitle: z.string().trim().max(160).optional().default(''),
      durationMinutes: z.coerce
        .number({ required_error: 'Duration is required' })
        .int('Duration must be a whole number of minutes')
        .min(1, 'Duration must be at least 1 minute')
        .max(180, 'Duration must be at most 180 minutes'),
    })
    .strip(),
};

const focusSummarySchema = {
  query: z
    .object({
      tz: optionalTimeZone,
      days: z.coerce.number().int().min(1).max(90).default(28),
    })
    .strip(),
};

const focusSessionIdSchema = {
  params: z.object({
    id: z.string().trim().min(1, 'Session id is required').max(64),
  }),
};

module.exports = {
  createFocusSessionSchema,
  focusSummarySchema,
  focusSessionIdSchema,
};
