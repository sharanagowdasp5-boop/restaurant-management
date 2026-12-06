import { Router } from 'express';
import { z } from 'zod';
import { AuditLog, Restaurant } from '../models.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../utils/errors.js';

const router = Router();
const schema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    address: z.string().trim().max(300),
    phone: z.string().trim().max(30),
    email: z.union([z.string().email().max(254), z.literal('')]),
    currency: z.string().regex(/^[A-Za-z]{3}$/),
    timezone: z.string().min(1).max(80),
    taxRate: z.number().min(0).max(1),
  }),
  params: z.object({}),
  query: z.object({}),
});

router.use(authenticate);

router.get('/', authorize('administrator', 'owner', 'manager'), asyncHandler(async (_req, res) => {
  const restaurant = await Restaurant.findOneAndUpdate(
    { key: 'primary' },
    { $setOnInsert: { key: 'primary', name: 'DineFlow Restaurant' } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  res.json({ restaurant });
}));

router.patch(
  '/',
  authorize('administrator', 'owner', 'manager'),
  validate(schema),
  asyncHandler(async (req, res) => {
    const restaurant = await Restaurant.findOneAndUpdate(
      { key: 'primary' },
      { ...req.validated.body, key: 'primary' },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
    if (!restaurant) throw new AppError('Restaurant settings could not be saved', 500);
    await AuditLog.create({ actor: req.user.id, action: 'restaurant.updated', targetType: 'Restaurant', targetId: restaurant.id });
    res.json({ restaurant });
  }),
);

export default router;
