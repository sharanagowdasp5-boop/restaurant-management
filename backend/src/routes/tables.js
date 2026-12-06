import { Router } from 'express';
import { z } from 'zod';
import { AuditLog, DiningTable } from '../models.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../utils/errors.js';

const router = Router();
const schema = (body, params = z.object({})) => z.object({ body, params, query: z.object({}) });
const tableFields = {
  label: z.string().trim().min(1).max(30),
  capacity: z.number().int().min(1).max(30),
  status: z.enum(['available', 'occupied', 'reserved', 'maintenance']),
  location: z.string().trim().max(80).optional(),
};

router.use(authenticate, authorize('administrator', 'owner', 'manager'));

router.get('/', asyncHandler(async (_req, res) => {
  const tables = await DiningTable.find().sort({ label: 1 });
  res.json({ tables });
}));

router.post(
  '/',
  validate(schema(z.object({ label: tableFields.label, capacity: tableFields.capacity, location: tableFields.location }))),
  asyncHandler(async (req, res) => {
    const table = await DiningTable.create(req.validated.body);
    await AuditLog.create({ actor: req.user.id, action: 'table.created', targetType: 'DiningTable', targetId: table.id });
    res.status(201).json({ table });
  }),
);

router.patch(
  '/:id',
  validate(schema(z.object({
    label: tableFields.label.optional(),
    capacity: tableFields.capacity.optional(),
    status: tableFields.status.optional(),
    location: tableFields.location,
  }).refine((value) => Object.keys(value).length > 0, 'At least one field is required'), z.object({ id: z.string().regex(/^[a-f\d]{24}$/i) }))),
  asyncHandler(async (req, res) => {
    const table = await DiningTable.findByIdAndUpdate(req.validated.params.id, req.validated.body, { new: true, runValidators: true });
    if (!table) throw new AppError('Table not found', 404);
    await AuditLog.create({ actor: req.user.id, action: 'table.updated', targetType: 'DiningTable', targetId: table.id });
    res.json({ table });
  }),
);

export default router;
