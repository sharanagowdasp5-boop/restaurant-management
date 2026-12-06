import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { rateLimit } from 'express-rate-limit';
import { config } from './config.js';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.routes.js';
import menuRoutes from './routes/menu.routes.js';
import orderRoutes from './routes/order.routes.js';
import diningRoutes from './routes/dining.js';
import userRoutes from './routes/users.js';
import employeeRoutes from './routes/employees.js';
import restaurantRoutes from './routes/restaurant.js';
import tableRoutes from './routes/tables.js';
import { errorHandler, notFound } from './middleware/error-handler.js';

export const app = express();

app.disable('x-powered-by');
app.use(pinoHttp({
  enabled: config.nodeEnv !== 'test',
  redact: ['req.headers.cookie', 'res.headers["set-cookie"]', 'req.headers["x-table-session"]'],
}));
app.use(helmet());
app.use(cors({
  origin: config.clientOrigins,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
  optionsSuccessStatus: 204,
}));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)
    && req.get('origin')
    && !config.clientOrigins.includes(req.get('origin'))) {
    return res.status(403).json({ error: 'Request origin is not allowed' });
  }
  return next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => config.nodeEnv === 'test',
});

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Restaurant Backend Running',
    database: 'Check /api/health',
  });
});

app.get('/api/health', (_req, res) => {
  const mongoConnected = mongoose.connection.readyState === 1;
  res.status(mongoConnected ? 200 : 503).json({
    success: mongoConnected,
    message: mongoConnected ? 'API is working' : 'Database connection unavailable',
    database: mongoConnected ? 'connected' : 'disconnected',
  });
});
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/menu', menuRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/dining', diningRoutes);
app.use('/api/users', userRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/restaurant', restaurantRoutes);
app.use('/api/tables', tableRoutes);
app.use(notFound);
app.use(errorHandler);
