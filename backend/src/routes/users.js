import { Router } from 'express';
import { z } from 'zod';
import { Customer, User } from '../models.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { findAuthUserById } from '../auth/identity.js';
import { updateAuthIdentity } from '../auth/identity-store.js';

const router = Router();
router.use(authenticate);

router.patch(
  '/me',
  validate(z.object({
    body: z.object({
      name: z.string().trim().min(2).max(100).optional(),
      dietaryNotes: z.string().trim().max(500).optional(),
    }).refine((value) => Object.keys(value).length > 0, 'At least one field is required'),
    params: z.object({}),
    query: z.object({}),
  })),
  asyncHandler(async (req, res) => {
    const { name, dietaryNotes } = req.validated.body;
    if (name !== undefined) {
      const authUser = await findAuthUserById(req.user.id);
      if (!authUser) throw new AppError('Authentication identity is not linked to this account', 409);
      await updateAuthIdentity(authUser, { name });
      req.user.name = name;
    }
    if (dietaryNotes !== undefined && req.user.role === 'customer') {
      await Customer.findOneAndUpdate({ user: req.user.id }, { dietaryNotes }, { runValidators: true });
    }
    res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role, status: req.user.status } });
  }),
);

router.get('/me', asyncHandler(async (req, res) => {
  const profile = {
    id: req.user.id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
    status: req.user.status,
    phone: req.user.phone,
  };
  if (req.user.role === 'customer') {
    const customer = await Customer.findOne({ user: req.user.id }).select('dietaryNotes preferences');
    profile.dietaryNotes = customer?.dietaryNotes || '';
    profile.preferences = customer?.preferences || [];
  }
  res.json({ user: profile });
}));

router.get('/:id', validate(z.object({
  body: z.object({}),
  params: z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }),
  query: z.object({}),
})), asyncHandler(async (req, res) => {
  if (req.validated.params.id !== req.user.id) throw new AppError('You do not have permission to access this user', 403);
  const user = await User.findById(req.user.id).select('name email role status phone createdAt');
  res.json({ user });
}));

export default router;
