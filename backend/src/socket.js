import { parse } from 'cookie';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { config } from './config.js';
import { User } from './models.js';
import { AuthSession } from './auth/models.js';

let socketServer;

export function attachSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: config.clientOrigins, credentials: true },
  });
  socketServer = io;

  io.use(async (socket, next) => {
    try {
      const cookies = parse(socket.handshake.headers.cookie || '');
      const token = cookies[config.cookieName];
      if (!token) return next(new Error('Authentication required'));
      const payload = jwt.verify(token, config.jwtSecret);
      if (typeof payload === 'string' || typeof payload.sid !== 'string') {
        return next(new Error('Session is invalid or expired'));
      }
      if (typeof payload.sub !== 'string' || !/^[a-f\d]{24}$/i.test(payload.sub)) {
        return next(new Error('Session is invalid or expired'));
      }
      const [session, user] = await Promise.all([
        AuthSession.findOne({
          sessionId: payload.sid,
          user: payload.sub,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        }),
        User.findById(payload.sub),
      ]);
      if (!session || !user || user.status !== 'active') return next(new Error('Account is unavailable'));
      if (user.passwordChangedAt && payload.iat * 1000 < new Date(user.passwordChangedAt).getTime()) {
        return next(new Error('Session is invalid or expired'));
      }
      socket.data.user = { id: user.id, role: user.role, expiresAt: payload.exp * 1000 };
      return next();
    } catch (error) {
      return next(new Error(error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' ? 'Session is invalid or expired' : 'Unable to authenticate socket connection'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.data.user.id}`);
    socket.join(`role:${socket.data.user.role}`);
    const expiresIn = Math.max(0, socket.data.user.expiresAt - Date.now());
    const expiryTimer = setTimeout(() => socket.disconnect(true), expiresIn);
    socket.once('disconnect', () => clearTimeout(expiryTimer));
  });

  return io;
}

export function disconnectUserSockets(userId) {
  socketServer?.in(`user:${userId}`).disconnectSockets(true);
}

export async function disconnectSocketsForSession(token) {
  if (!token) return;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (typeof payload !== 'string' && payload.sub) {
      if (typeof payload.sub === 'string' && /^[a-f\d]{24}$/i.test(payload.sub)) {
        disconnectUserSockets(payload.sub);
      }
    }
  } catch (error) {
    if (!['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) throw error;
  }
}
