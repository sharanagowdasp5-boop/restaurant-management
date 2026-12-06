import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config.js';
import { Customer, User } from '../models.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { createOtp, hashOtp, verifyOtp } from '../utils/otp.js';
import { sendOtpEmail } from '../services/email.js';
import { disconnectUserSockets, disconnectSocketsForSession } from '../socket.js';

const router = Router();
const emailSchema = z.string().email().max(254).transform((value) => value.toLowerCase());
const passwordSchema = z.string().min(10).max(72)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password cannot exceed 72 UTF-8 bytes')
  .regex(/[a-z]/, 'Must include a lowercase letter')
  .regex(/[A-Z]/, 'Must include an uppercase letter')
  .regex(/[0-9]/, 'Must include a number');
const otpExpiry = () => new Date(Date.now() + 10 * 60 * 1000);
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, status: user.status });
const authSchema = (body) => z.object({ body, params: z.object({}), query: z.object({}) });

function setSessionCookie(res, user) {
  const token = jwt.sign({ sub: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 12 * 60 * 60 * 1000,
  });
}

router.post(
  '/register',
  validate(authSchema(z.object({
    name: z.string().trim().min(2).max(100),
    email: emailSchema,
    password: passwordSchema,
    phone: z.string().trim().max(30).optional(),
  }))),
  asyncHandler(async (req, res) => {
    const { name, email, password, phone } = req.validated.body;
    if (await User.exists({ email })) throw new AppError('Unable to register with those details', 409);

    const code = createOtp();
    const user = await User.create({
      name, email, phone, role: 'customer', status: 'pending',
      passwordHash: await hashPassword(password),
      emailVerificationCodeHash: hashOtp(code),
      emailVerificationExpiresAt: otpExpiry(),
    });
    try {
      await Customer.create({ user: user.id });
      await sendOtpEmail(email, code, 'verify');
    } catch (error) {
      await Promise.all([Customer.deleteOne({ user: user.id }), User.deleteOne({ _id: user.id })]);
      throw error;
    }
    res.status(201).json({ message: 'A verification code has been sent to your email address' });
  }),
);

router.post(
  '/verify-otp',
  validate(authSchema(z.object({ email: emailSchema, code: z.string().regex(/^\d{6}$/) }))),
  asyncHandler(async (req, res) => {
    const { email, code } = req.validated.body;
    const user = await User.findOne({ email, role: 'customer' }).select('+emailVerificationCodeHash');
    if (!user || user.status !== 'pending' || !user.emailVerificationCodeHash || user.emailVerificationExpiresAt < new Date() || !verifyOtp(code, user.emailVerificationCodeHash)) {
      throw new AppError('Verification code is invalid or expired', 400);
    }
    user.status = 'active';
    user.emailVerifiedAt = new Date();
    user.emailVerificationCodeHash = undefined;
    user.emailVerificationExpiresAt = undefined;
    await user.save();
    setSessionCookie(res, user);
    res.json({ user: publicUser(user) });
  }),
);

router.post(
  '/accept-invite',
  validate(authSchema(z.object({
    email: emailSchema,
    code: z.string().regex(/^\d{6}$/),
    password: passwordSchema,
  }))),
  asyncHandler(async (req, res) => {
    const { email, code, password } = req.validated.body;
    const user = await User.findOne({ email, role: { $in: ['manager', 'waiter', 'chef', 'cashier'] } }).select('+emailVerificationCodeHash');
    if (!user || user.status !== 'pending' || !user.emailVerificationCodeHash || user.emailVerificationExpiresAt < new Date() || !verifyOtp(code, user.emailVerificationCodeHash)) {
      throw new AppError('Invitation code is invalid or expired', 400);
    }
    user.passwordHash = await hashPassword(password);
    user.emailVerifiedAt = new Date();
    user.emailVerificationCodeHash = undefined;
    user.emailVerificationExpiresAt = undefined;
    await user.save();
    res.json({ message: 'Invitation accepted. An administrator must approve your account before you can sign in.' });
  }),
);

router.post(
  '/login',
  validate(authSchema(z.object({
    email: emailSchema,
    password: z.string().min(1).max(72),
    role: z.enum(['customer', 'manager', 'waiter', 'chef', 'cashier', 'administrator']).optional(),
  }))),
  asyncHandler(async (req, res) => {
    const { email, password, role } = req.validated.body;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await verifyPassword(password, user.passwordHash)) || (role && role !== user.role)) {
      throw new AppError('Email, password, or account type is incorrect', 401);
    }
    if (user.status === 'pending') throw new AppError('Please verify your email before signing in', 403);
    if (user.status !== 'active') throw new AppError('This account is unavailable', 403);
    setSessionCookie(res, user);
    res.json({ user: publicUser(user) });
  }),
);

router.post('/logout', (req, res) => {
  disconnectSocketsForSession(req.cookies[config.cookieName]);
  res.clearCookie(config.cookieName, { httpOnly: true, secure: config.nodeEnv === 'production', sameSite: 'strict', path: '/' });
  res.json({ message: 'Signed out' });
});

router.get('/me', authenticate, (req, res) => res.json({ user: publicUser(req.user) }));

router.post(
  '/forgot-password',
  validate(authSchema(z.object({ email: emailSchema }))),
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: req.validated.body.email, status: 'active' }).select('+passwordResetCodeHash');
    if (user) {
      const code = createOtp();
      user.passwordResetCodeHash = hashOtp(code);
      user.passwordResetExpiresAt = otpExpiry();
      await user.save();
      try {
        await sendOtpEmail(user.email, code, 'reset');
      } catch (error) {
        user.passwordResetCodeHash = undefined;
        user.passwordResetExpiresAt = undefined;
        await user.save();
        throw error;
      }
    }
    res.json({ message: 'If an active account exists for that email, a reset code has been sent' });
  }),
);

router.post(
  '/reset-password',
  validate(authSchema(z.object({ email: emailSchema, code: z.string().regex(/^\d{6}$/), password: passwordSchema }))),
  asyncHandler(async (req, res) => {
    const { email, code, password } = req.validated.body;
    const user = await User.findOne({ email, status: 'active' }).select('+passwordResetCodeHash');
    if (!user || !user.passwordResetCodeHash || user.passwordResetExpiresAt < new Date() || !verifyOtp(code, user.passwordResetCodeHash)) {
      throw new AppError('Reset code is invalid or expired', 400);
    }
    user.passwordHash = await hashPassword(password);
    user.passwordChangedAt = new Date();
    user.passwordResetCodeHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
    disconnectUserSockets(user.id);
    res.json({ message: 'Password updated. Please sign in with your new password.' });
  }),
);

export default router;
