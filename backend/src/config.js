import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../.env') });

const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

if (process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long');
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

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  dnsServers: (process.env.DNS_SERVERS || '8.8.8.8,1.1.1.1').split(',').map((server) => server.trim()).filter(Boolean),
  mongoUri,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  cookieName: process.env.COOKIE_NAME || 'dineflow_session',
  mailFrom: process.env.MAIL_FROM || 'DineFlow <no-reply@example.com>',
};
