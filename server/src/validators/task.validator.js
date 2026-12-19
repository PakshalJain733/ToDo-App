const { z } = require('zod');
const { isValidTimeZone } = require('../utils/time');

const priorityEnum = z.enum(['low', 'medium', 'high']);
const statusEnum = z.enum(['pending', 'completed']);
const viewEnum = z.enum(['all', 'today', 'pending', 'completed', 'overdue', 'upcoming']);
const sortEnum = z.enum([
  'dueDate_asc',
  'dueDate_desc',
  'createdAt_desc',
  'createdAt_asc',
  'priority_desc',
  'priority_asc',
  'title_asc',
]);

const optionalString = (maxLen = 200) =>
  z.preprocess(
    (val) => (val === undefined || val === null ? undefined : String(val)),
    z.string().trim().max(maxLen).optional()
  );

const optionalIsoDate = z.preprocess(
  (val) => (val === undefined || val === null || val === '' ? undefined : val),
  z
    .string()
    .refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid date format')
    .transform((s) => new Date(s))
    .optional()
);

const nullableIsoDate = z.preprocess(
  (val) => (val === '' || val === null ? null : val),
  z
    .union([
      z.null(),
      z
        .string()
        .refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid due date')
        .transform((s) => new Date(s)),
    ])
    .optional()
);

const optionalTimeZone = z.preprocess(
  (val) => (val === undefined || val === null || val === '' ? undefined : String(val)),
  z
    .string()
    .refine((tz) => isValidTimeZone(tz), 'Invalid IANA timezone')
    .optional()
);

const taskIdParams = z.object({
  id: z.string().trim().min(1, 'Task id is required').max(64),
});

const createTaskSchema = {
  body: z
    .object({
      title: z
        .string({ required_error: 'Title is required' })
        .trim()
        .min(1, 'Title cannot be empty')
        .max(160, 'Title must be at most 160 characters'),
      description: z
        .string()
        .trim()
        .max(2000, 'Description must be at most 2000 characters')
        .optional()
        .default(''),
      priority: priorityEnum.optional().default('medium'),
      dueDate: nullableIsoDate.transform((v) => (v === undefined ? null : v)),
    })
    .strip(),
};

const updateTaskSchema = {
  params: taskIdParams,
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(1, 'Title cannot be empty')
        .max(160, 'Title must be at most 160 characters')
        .optional(),
      description: z.string().trim().max(2000, 'Description must be at most 2000 characters').optional(),
      priority: priorityEnum.optional(),
      status: statusEnum.optional(),
      dueDate: nullableIsoDate,
    })
    .strip()
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
};

const taskIdSchema = {
  params: taskIdParams,
};

const listTasksSchema = {
  query: z
    .object({
      view: z.preprocess(
        (v) => (v === undefined || v === '' ? undefined : String(v)),
        viewEnum.optional().default('all')
      ),
      status: z.preprocess(
        (v) => (v === undefined || v === '' ? undefined : String(v)),
        statusEnum.optional()
      ),
      priority: z.preprocess(
        (v) => (v === undefined || v === '' ? undefined : String(v)),
        priorityEnum.optional()
      ),
      search: optionalString(160),
      dueFrom: optionalIsoDate,
      dueTo: optionalIsoDate,
      tz: optionalTimeZone,
      sort: z.preprocess(
        (v) => (v === undefined || v === '' ? undefined : String(v)),
        sortEnum.optional().default('dueDate_asc')
      ),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
    })
    .strip(),
};

const insightsQuerySchema = {
  query: z
    .object({
      tz: optionalTimeZone,
    })
    .strip(),
};

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  taskIdSchema,
  listTasksSchema,
  insightsQuerySchema,
};
