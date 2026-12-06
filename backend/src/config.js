import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const developmentOrigins = nodeEnv === 'production' ? [] : [
  'http://localhost:3000',
  'http://localhost:4173',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175',
];
const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);
const configuredClientOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const clientOrigins = [...new Set([...configuredClientOrigins, ...developmentOrigins])];

if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

if (process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long');
}

if (nodeEnv === 'production' && !configuredClientOrigins.some((origin) => {
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.protocol === 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(parsedOrigin.hostname);
  } catch {
    return false;
  }
})) {
  throw new Error('CLIENT_ORIGIN must include the exact deployed HTTPS frontend origin in production.');
}

const mongoUri = process.env.MONGODB_URI.trim();
if (!/^mongodb(?:\+srv)?:\/\//i.test(mongoUri)) {
  throw new Error('MONGODB_URI must start with mongodb:// or mongodb+srv://');
}

let parsedMongoUri;
try {
  parsedMongoUri = new URL(mongoUri);
} catch {
  throw new Error('MONGODB_URI must be a valid MongoDB connection string');
}
if (parsedMongoUri.username && !parsedMongoUri.password) {
  throw new Error('MONGODB_URI is missing the database user password. Add its URL-encoded value in backend/.env.');
}

if (!clientOrigins.length || clientOrigins.some((origin) => {
  try {
    const parsedOrigin = new URL(origin);
    return !['http:', 'https:'].includes(parsedOrigin.protocol) || parsedOrigin.origin !== origin;
  } catch {
    return true;
  }
})) {
  throw new Error('CLIENT_ORIGIN must contain one or more exact HTTP or HTTPS origins separated by commas.');
}

export const config = {
  nodeEnv,
  port: Number(process.env.PORT) || 5000,
  clientOrigin: clientOrigins[0],
  clientOrigins,
  dnsServers: (process.env.DNS_SERVERS || '8.8.8.8,1.1.1.1').split(',').map((server) => server.trim()).filter(Boolean),
  mongoUri,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '15m',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  cookieName: process.env.COOKIE_NAME || 'dineflow_session',
  refreshCookieName: process.env.REFRESH_COOKIE_NAME || 'dineflow_refresh',
  mailFrom: process.env.MAIL_FROM || 'DineFlow <no-reply@example.com>',
};
