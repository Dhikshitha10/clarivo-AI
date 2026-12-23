import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Always load backend/.env regardless of process.cwd()
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const cleanEnvValue = (val, fallback = '') => {
  const raw = (val || fallback).trim();
  return raw.replace(/^["']|["']$/g, '').trim();
};

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 8080,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:8080',
  mongoUri: process.env.MONGO_URI || '',
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS) || 24,
  rememberMeDays: Number(process.env.REMEMBER_ME_DAYS) || 30,
  resetTokenTtlMinutes: Number(process.env.RESET_TOKEN_TTL_MINUTES) || 15,
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'CLARIVO <noreply@clarivo.ai>',
  },
  ai: {
    geminiApiKey: cleanEnvValue(process.env.GEMINI_API_KEY),
    geminiModel: cleanEnvValue(process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite'),
    geminiFallbackModel: cleanEnvValue(process.env.GEMINI_FALLBACK_MODEL),
    provider: process.env.AI_PROVIDER || '',
    apiKey: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || '',
    apiUrl: process.env.AI_API_URL || '',
  },
};

export default env;
