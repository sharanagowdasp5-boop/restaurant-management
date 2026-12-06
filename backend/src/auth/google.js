import { OAuth2Client } from 'google-auth-library';
import { config } from '../config.js';
import { AppError } from '../utils/errors.js';

let client;

export async function verifyGoogleIdToken(idToken) {
  if (!config.googleClientId) {
    throw new AppError('Google sign-in is not configured on the server.', 503);
  }
  if (!client) client = new OAuth2Client(config.googleClientId);

  let payload;
  try {
    const ticket = await client.verifyIdToken({ idToken, audience: config.googleClientId });
    payload = ticket.getPayload();
  } catch {
    throw new AppError('Google credential is invalid or expired.', 401);
  }
  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new AppError('Google must provide a verified email address.', 401);
  }
  return {
    subject: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name?.trim().slice(0, 100) || payload.email.split('@')[0],
  };
}
