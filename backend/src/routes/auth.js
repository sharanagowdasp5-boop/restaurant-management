import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { User } from '../models.js';
import { AuthSession } from '../auth/models.js';
import {
  consumeInvitationToken,
  consumePasswordResetToken,
  issueInvitationToken,
  issuePasswordResetToken,
} from '../auth/action-tokens.js';
import { disconnectUserSockets } from '../socket.js';
import { createAuthIdentity, deleteAuthIdentity, updateAuthIdentity } from '../auth/identity-store.js';
import {
  findAuthUserByEmail,
  findAuthUserByGoogleSubject,
  findAuthUserById,
  findAuthUserByPhoneWithPassword,
  publicAuthUser,
  updateAuthUser,
} from '../auth/identity.js';
import { sendInvitationEmail, sendPasswordResetEmail, assertEmailDeliveryConfigured } from '../services/email.js';
import { verifyGoogleIdToken } from '../auth/google.js';
import { clearSessionCookies, createSession, revokeRequestSession, rotateSession } from '../auth/session.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

const router = Router();
const emailSchema = z.string().email().max(254).transform((value) => value.toLowerCase());
const phoneSchema = z.string().regex(/^\+[1-9]\d{7,14}$/, 'Use an E.164 phone number including its country calling code');
const passwordSchema = z.string().min(10).max(72)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password cannot exceed 72 UTF-8 bytes')
  .regex(/[a-z]/, 'Must include a lowercase letter')
  .regex(/[A-Z]/, 'Must include an uppercase letter')
  .regex(/[0-9]/, 'Must include a number');
const actionTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const termsAcceptedSchema = z.literal(true, { error: 'You must accept the Terms and Conditions' });
const authSchema = (body) => z.object({ body, params: z.object({}), query: z.object({}) });
const userIdSchema = z.string().regex(/^[a-f\d]{24}$/i);
const actionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { error: 'Too many account requests. Please wait before trying again.' },
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { error: 'Too many sign-in attempts. Please wait before trying again.' },
});
const employeeRoles = new Set(['manager', 'waiter', 'chef', 'cashier']);

function uniqueConflict(error, message) {
  if (error?.code === 11000) throw new AppError(message, 409);
  throw error;
}

async function createAccountOrConflict(details, message) {
  try {
    return await createAuthIdentity(details);
  } catch (error) {
    uniqueConflict(error, message);
  }
}

const loginBodySchema = z.object({
  identifier: z.string().trim().min(1).max(254).optional(),
  email: emailSchema.optional(),
  phone: phoneSchema.optional(),
  password: z.string().min(1).max(72),
  rememberMe: z.boolean().default(false),
}).refine(
  (value) => [value.identifier, value.email, value.phone].filter(Boolean).length === 1,
  { message: 'Enter one email address or mobile number', path: ['identifier'] },
);

router.post(
  '/register',
  validate(authSchema(z.object({
    name: z.string().trim().min(2).max(100),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    termsAccepted: termsAcceptedSchema,
    role: z.literal('customer').optional(),
  }))),
  asyncHandler(async (req, res) => {
    const { name, email, phone, password } = req.validated.body;
    const user = await createAccountOrConflict({
      name,
      email,
      phone,
      passwordHash: await hashPassword(password),
      role: 'customer',
      status: 'active',
      termsAcceptedAt: new Date(),
    }, 'An account already exists for that email or mobile number');
    res.status(201).json({ user: publicAuthUser(user), message: 'Your account is ready. Sign in to continue.' });
  }),
);

router.post(
  '/register-owner',
  actionLimiter,
  validate(authSchema(z.object({
    name: z.string().trim().min(2).max(100),
    email: emailSchema,
    phone: phoneSchema,
    password: passwordSchema,
    restaurantName: z.string().trim().min(2).max(120),
    businessAddress: z.string().trim().max(300).optional(),
    termsAccepted: termsAcceptedSchema,
    role: z.never().optional(),
  }))),
  asyncHandler(async (req, res) => {
    const { name, email, phone, password, restaurantName, businessAddress } = req.validated.body;
    const user = await createAccountOrConflict({
      name,
      email,
      phone,
      passwordHash: await hashPassword(password),
      role: 'owner',
      status: 'pending',
      termsAcceptedAt: new Date(),
      ownerApplication: { restaurantName, businessAddress: businessAddress || '' },
    }, 'An account already exists for that email or mobile number');
    res.status(201).json({
      user: publicAuthUser(user),
      message: 'Your restaurant administrator application has been submitted for review.',
    });
  }),
);

router.post(
  '/login',
  loginLimiter,
  validate(authSchema(loginBodySchema)),
  asyncHandler(async (req, res) => {
    const { identifier, email: suppliedEmail, phone: suppliedPhone, password, rememberMe } = req.validated.body;
    let email = suppliedEmail;
    let phone = suppliedPhone;
    if (identifier) {
      if (identifier.includes('@')) {
        const parsedEmail = emailSchema.safeParse(identifier);
        if (!parsedEmail.success) throw new AppError('Enter a valid email address or mobile number', 400);
        email = parsedEmail.data;
      } else {
        const parsedPhone = phoneSchema.safeParse(identifier);
        if (!parsedPhone.success) throw new AppError('Enter a valid email address or mobile number', 400);
        phone = parsedPhone.data;
      }
    }

    const user = email
      ? await findAuthUserByEmail(email, { includePasswordHash: true })
      : await findAuthUserByPhoneWithPassword(phone);
    if (!user?.passwordHash || !(await verifyPassword(password, user.passwordHash))) {
      throw new AppError('Email, mobile number, or password is incorrect', 401);
    }
    if (user.status === 'pending') {
      throw new AppError(user.role === 'owner'
        ? 'Your restaurant administrator application is awaiting approval.'
        : 'Your account is awaiting administrator approval.', 403);
    }
    if (user.status !== 'active') throw new AppError('This account is unavailable', 403);
    await createSession(res, user, rememberMe);
    res.json({ user: publicAuthUser(user) });
  }),
);

router.post(
  '/google',
  loginLimiter,
  validate(authSchema(z.object({
    credential: z.string().min(20).max(8192),
    termsAccepted: z.boolean().optional(),
  }))),
  asyncHandler(async (req, res) => {
    const { credential, termsAccepted } = req.validated.body;
    const google = await verifyGoogleIdToken(credential);
    let user = await findAuthUserByGoogleSubject(google.subject);

    if (!user) {
      const existing = await findAuthUserByEmail(google.email);
      if (existing) {
        if (existing.role !== 'customer' || !['active', 'pending'].includes(existing.status)) {
          throw new AppError('Sign in with your existing account, then link Google from account settings.', 409);
        }
        try {
          user = existing.status === 'pending'
            ? await updateAuthIdentity(existing, { googleSubject: google.subject, status: 'active' })
            : await updateAuthUser(existing.id, { googleSubject: google.subject });
        } catch (error) {
          uniqueConflict(error, 'This Google account is already linked to another DineFlow account.');
        }
      } else {
        if (!termsAccepted) throw new AppError('You must accept the Terms and Conditions to create an account', 400);
        try {
          user = await createAuthIdentity({
            name: google.name,
            email: google.email,
            googleSubject: google.subject,
            role: 'customer',
            status: 'active',
            termsAcceptedAt: new Date(),
          });
        } catch (error) {
          uniqueConflict(error, 'Unable to create a customer account for this Google identity.');
        }
      }
    }

    if (user.status !== 'active') throw new AppError('This account is unavailable', 403);
    await createSession(res, user, false);
    res.json({ user: publicAuthUser(user) });
  }),
);

router.post(
  '/google/link',
  authenticate,
  validate(authSchema(z.object({ credential: z.string().min(20).max(8192) }))),
  asyncHandler(async (req, res) => {
    const google = await verifyGoogleIdToken(req.validated.body.credential);
    if (google.email !== req.authUser.email) {
      throw new AppError('The verified Google email must match your signed-in account email.', 409);
    }
    try {
      await updateAuthUser(req.authUser.id, { googleSubject: google.subject });
    } catch (error) {
      uniqueConflict(error, 'This Google account is already linked to another DineFlow account.');
    }
    res.json({ message: 'Google sign-in is linked to your account.' });
  }),
);

router.post(
  '/accept-invite',
  actionLimiter,
  validate(authSchema(z.object({
    token: actionTokenSchema,
    password: passwordSchema,
  }))),
  asyncHandler(async (req, res) => {
    const { token, password } = req.validated.body;
    const invitation = await consumeInvitationToken(token, 'admin_invite')
      || await consumeInvitationToken(token, 'staff_invite');
    if (!invitation) throw new AppError('Invitation link is invalid or expired', 400);
    const user = await findAuthUserById(invitation.user);
    const expectedRole = invitation.purpose === 'admin_invite' ? 'administrator' : null;
    if (!user || user.status !== 'pending'
      || (expectedRole ? user.role !== expectedRole : !employeeRoles.has(user.role))) {
      throw new AppError('Invitation link is invalid or expired', 400);
    }
    const updated = await updateAuthIdentity(user, {
      passwordHash: await hashPassword(password),
      ...(expectedRole ? { status: 'active' } : {}),
    });
    res.json({
      message: updated.status === 'active'
        ? 'Administrator invitation accepted. You can now sign in.'
        : 'Invitation accepted. An administrator must approve your account before you can sign in.',
    });
  }),
);

router.post(
  '/forgot-password',
  actionLimiter,
  validate(authSchema(z.object({ email: emailSchema }))),
  asyncHandler(async (req, res) => {
    assertEmailDeliveryConfigured();
    const user = await findAuthUserByEmail(req.validated.body.email);
    if (user?.status === 'active') {
      const token = await issuePasswordResetToken(user.id);
      try {
        await sendPasswordResetEmail(user.email, token);
      } catch (error) {
        await consumePasswordResetToken(token);
        throw error;
      }
    }
    res.json({ message: 'If an active account exists for that email, a password reset link has been sent.' });
  }),
);

router.post(
  '/reset-password',
  actionLimiter,
  validate(authSchema(z.object({
    token: actionTokenSchema,
    password: passwordSchema,
  }))),
  asyncHandler(async (req, res) => {
    const resetToken = await consumePasswordResetToken(req.validated.body.token);
    if (!resetToken) throw new AppError('Password reset link is invalid or expired', 400);
    const user = await findAuthUserById(resetToken.user);
    if (!user || user.status !== 'active') throw new AppError('Password reset link is invalid or expired', 400);
    await updateAuthUser(user.id, {
      passwordHash: await hashPassword(req.validated.body.password),
      passwordChangedAt: new Date(),
    });
    await AuthSession.updateMany(
      { user: user.id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    disconnectUserSockets(user.id);
    clearSessionCookies(res);
    res.json({ message: 'Password updated. Sign in with your new password.' });
  }),
);

router.post('/refresh', asyncHandler(async (req, res) => {
  const user = await rotateSession(req, res);
  res.json({ user });
}));

router.post('/logout', asyncHandler(async (req, res) => {
  const mongoUserId = await revokeRequestSession(req);
  if (mongoUserId) disconnectUserSockets(mongoUserId);
  clearSessionCookies(res);
  res.json({ message: 'Signed out' });
}));

router.get('/me', authenticate, (req, res) => res.json({ user: publicAuthUser(req.authUser) }));

router.get(
  '/owner-applications',
  authenticate,
  authorize('administrator'),
  asyncHandler(async (_req, res) => {
    const users = await User.find({
      role: 'owner',
      status: 'pending',
      'ownerApplication.status': 'pending',
    })
      .select('name email phone ownerApplication')
      .sort({ 'ownerApplication.submittedAt': 1 })
      .lean();
    const applications = users.map((user) => ({
      userId: String(user._id),
      name: user.name,
      email: user.email,
      phone: user.phone,
      restaurantName: user.ownerApplication.restaurantName,
      businessAddress: user.ownerApplication.businessAddress,
      submittedAt: user.ownerApplication.submittedAt,
    }));
    res.json({ applications });
  }),
);

router.patch(
  '/owner-applications/:userId/approve',
  authenticate,
  authorize('administrator'),
  validate(z.object({
    body: z.object({}),
    params: z.object({ userId: userIdSchema }),
    query: z.object({}),
  })),
  asyncHandler(async (req, res) => {
    const user = await findAuthUserById(req.validated.params.userId);
    if (!user || user.role !== 'owner' || user.status !== 'pending') {
      throw new AppError('Pending owner application not found.', 404);
    }
    const approved = await User.findOneAndUpdate(
      { _id: user.id, role: 'owner', status: 'pending', 'ownerApplication.status': 'pending' },
      {
        $set: {
          status: 'active',
          'ownerApplication.status': 'approved',
          'ownerApplication.reviewedBy': req.authUser.id,
          'ownerApplication.reviewedAt': new Date(),
        },
      },
      { new: true, runValidators: true },
    );
    if (!approved) throw new AppError('Pending owner application not found.', 404);
    res.json({ user: publicAuthUser(approved), message: 'Owner account approved.' });
  }),
);

router.patch(
  '/owner-applications/:userId/reject',
  authenticate,
  authorize('administrator'),
  validate(z.object({
    body: z.object({ note: z.string().trim().max(500).optional() }),
    params: z.object({ userId: userIdSchema }),
    query: z.object({}),
  })),
  asyncHandler(async (req, res) => {
    const user = await findAuthUserById(req.validated.params.userId);
    if (!user || user.role !== 'owner' || user.status !== 'pending') {
      throw new AppError('Pending owner application not found.', 404);
    }
    const rejected = await User.findOneAndUpdate(
      { _id: user.id, role: 'owner', status: 'pending', 'ownerApplication.status': 'pending' },
      {
        $set: {
          status: 'suspended',
          'ownerApplication.status': 'rejected',
          'ownerApplication.reviewedBy': req.authUser.id,
          'ownerApplication.reviewedAt': new Date(),
          'ownerApplication.reviewNote': req.validated.body.note || '',
        },
      },
      { new: true, runValidators: true },
    );
    if (!rejected) throw new AppError('Pending owner application not found.', 404);
    disconnectUserSockets(user.id);
    res.json({ message: 'Owner application rejected.' });
  }),
);

router.post(
  '/admin-accounts',
  authenticate,
  authorize('administrator'),
  validate(authSchema(z.object({
    name: z.string().trim().min(2).max(100),
    email: emailSchema,
  }))),
  asyncHandler(async (req, res) => {
    assertEmailDeliveryConfigured();
    const { name, email } = req.validated.body;
    const user = await createAccountOrConflict({
      name,
      email,
      passwordHash: await hashPassword(randomBytes(32).toString('base64url')),
      role: 'administrator',
      status: 'pending',
    }, 'An account already exists for that email');
    try {
      const token = await issueInvitationToken(user.id, 'admin_invite');
      await sendInvitationEmail(user.email, token, 'administrator');
    } catch (error) {
      await deleteAuthIdentity(user);
      throw error;
    }
    res.status(201).json({ message: 'Administrator invitation link sent.' });
  }),
);

export default router;
