import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(5001),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 chars'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_NAME: z.string().default('moodly_token'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  INVITE_BASE_URL: z.string().default('http://localhost:5173/join'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  // In test/dev without env, allow a soft fallback only for test; otherwise throw.
  if (process.env.NODE_ENV === 'test') {
    // provide defaults for tests
  } else {
    throw new Error('Invalid environment variables');
  }
}

export const env = parsed.success
  ? parsed.data
  : {
      PORT: 5001,
      NODE_ENV: 'test' as const,
      MONGODB_URI: 'mongodb://localhost:27017/moodly_test',
      CLIENT_URL: 'http://localhost:5173',
      JWT_SECRET: 'test_secret_1234567890',
      JWT_EXPIRES_IN: '7d',
      COOKIE_NAME: 'moodly_token',
      CLOUDINARY_CLOUD_NAME: '',
      CLOUDINARY_API_KEY: '',
      CLOUDINARY_API_SECRET: '',
      INVITE_BASE_URL: 'http://localhost:5173/join',
    };
