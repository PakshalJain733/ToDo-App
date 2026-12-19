const path = require('path');
const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const boolFromEnv = (defaultValue) =>
  z
    .string()
    .optional()
    .transform((val) => {
      if (val === undefined || val === '') return defaultValue;
      return val.toLowerCase() === 'true' || val === '1';
    });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().optional().default('mongodb://127.0.0.1:27017/tempo'),
  USE_MEMORY_DB: boolFromEnv(false),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  COOKIE_NAME: z.string().min(1).default('tempo_token'),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_SECURE: z.string().optional(),
});

function loadEnv() {
  const raw = {
    ...process.env,
    JWT_SECRET:
      process.env.JWT_SECRET ||
      (process.env.NODE_ENV === 'test'
        ? 'test-only-jwt-secret-key-do-not-use-in-prod'
        : process.env.USE_MEMORY_DB === 'true' && process.env.NODE_ENV !== 'production'
          ? 'dev-memory-jwt-secret-change-in-production'
          : undefined),
  };

  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const env = parsed.data;

  if (env.USE_MEMORY_DB && env.NODE_ENV === 'production') {
    throw new Error(
      'USE_MEMORY_DB=true is strictly forbidden when NODE_ENV=production. Provide a real MONGODB_URI.'
    );
  }

  const cookieSecure =
    env.COOKIE_SECURE !== undefined && env.COOKIE_SECURE !== ''
      ? env.COOKIE_SECURE.toLowerCase() === 'true' || env.COOKIE_SECURE === '1'
      : env.NODE_ENV === 'production';

  if (env.COOKIE_SAMESITE === 'none' && !cookieSecure && env.NODE_ENV === 'production') {
    throw new Error('COOKIE_SAMESITE=none requires COOKIE_SECURE=true in production.');
  }

  return {
    ...env,
    COOKIE_SECURE: cookieSecure,
    CORS_ORIGINS: env.CORS_ORIGIN.split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

const env = loadEnv();

module.exports = env;
