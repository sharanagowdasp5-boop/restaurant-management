import { Router } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { AuditLog, DiningTable, TableSession, User } from '../models.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../utils/errors.js';
import { config } from '../config.js';

const router = Router();
const schema = (body, params = z.object({})) => z.object({ body, params, query: z.object({}) });
const id = z.string().regex(/^[a-f\d]{24}$/i);
const managers = ['administrator', 'owner', 'manager'];
const tableFields = {
  label: z.string().trim().min(1).max(30),
  capacity: z.number().int().min(1).max(30),
  status: z.enum(['available', 'reserved', 'occupied', 'ordering', 'preparing', 'serving', 'payment_pending', 'cleaning', 'out_of_service', 'maintenance']),
  location: z.string().trim().max(80).optional(),
  assignedWaiter: id.nullable().optional(),
};

router.use(authenticate);

router.get('/', authorize(...managers, 'waiter', 'cashier'), asyncHandler(async (req, res) => {
  const filter = req.user.role === 'waiter' ? { assignedWaiter: req.user.id } : {};
  const legacyTables = await DiningTable.find({ ...filter, qrCodeId: { $exists: false } });
  for (const table of legacyTables) {
    table.qrCodeId = randomBytes(16).toString('base64url');
    await table.save();
  }
  const tables = await DiningTable.find(filter).sort({ label: 1 });
  const sessions = await TableSession.find({
    table: { $in: tables.map((table) => table._id) },
    status: 'active',
    expiresAt: { $gt: new Date() },
  }).select('table expiresAt updatedAt');
  const activeByTable = new Map(sessions.map((session) => [String(session.table), session]));
  res.json({
    tables: tables.map((table) => ({
      ...table.toObject(),
      activeSession: activeByTable.get(String(table._id)) || null,
    })),
  });
}));

router.post(
  '/',
  authorize(...managers),
  validate(schema(z.object({ label: tableFields.label, capacity: tableFields.capacity, location: tableFields.location }))),
  asyncHandler(async (req, res) => {
    const table = await DiningTable.create(req.validated.body);
    await AuditLog.create({ actor: req.user.id, action: 'table.created', targetType: 'DiningTable', targetId: table.id });
    res.status(201).json({ table });
  }),
);

router.patch(
  '/:id',
  authorize(...managers),
  validate(schema(z.object({
    label: tableFields.label.optional(),
    capacity: tableFields.capacity.optional(),
    status: tableFields.status.optional(),
    location: tableFields.location,
    assignedWaiter: tableFields.assignedWaiter,
  }).refine((value) => Object.keys(value).length > 0, 'At least one field is required'), z.object({ id }))),
  asyncHandler(async (req, res) => {
    const table = await DiningTable.findById(req.validated.params.id);
    if (!table) throw new AppError('Table not found', 404);
    const { status, assignedWaiter } = req.validated.body;
    if (assignedWaiter && !(await User.exists({ _id: assignedWaiter, role: 'waiter', status: 'active' }))) {
      throw new AppError('Choose an active waiter from this restaurant team', 400);
    }
    if (status === 'available' || status === 'cleaning') {
      throw new AppError('Use the table cleaning confirmation action to change this status', 409);
    }
    if (status && await TableSession.exists({ table: table._id, status: 'active', expiresAt: { $gt: new Date() } })
      && ['out_of_service', 'maintenance'].includes(status)) {
      throw new AppError('Settle the active dining session before changing this table status', 409);
    }
    Object.assign(table, req.validated.body);
    await table.save();
    await AuditLog.create({ actor: req.user.id, action: 'table.updated', targetType: 'DiningTable', targetId: table.id });
    res.json({ table });
  }),
);

router.post(
  '/:id/session',
  authorize(...managers, 'waiter'),
  validate(schema(z.object({ expiresInMinutes: z.number().int().min(15).max(720).optional() }), z.object({ id }))),
  asyncHandler(async (req, res) => {
    const table = await DiningTable.findById(req.validated.params.id);
    if (!table) throw new AppError('Table not found', 404);
    if (req.user.role === 'waiter' && table.assignedWaiter?.toString() !== req.user.id) {
      throw new AppError('This table is not assigned to you', 403);
    }
    if (['out_of_service', 'maintenance', 'cleaning'].includes(table.status)) {
      throw new AppError('This table cannot start a dining session', 409);
    }
    await TableSession.updateMany(
      { table: table._id, status: 'active' },
      { $set: { status: 'expired', closedAt: new Date() } },
    );
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + (req.validated.body.expiresInMinutes || 360) * 60_000);
    const session = await TableSession.create({
      table: table._id,
      tokenHash: createHash('sha256').update(token).digest('hex'),
      status: 'active',
      expiresAt,
      openedBy: req.user.id,
    });
    table.status = 'occupied';
    await table.save();
    await AuditLog.create({ actor: req.user.id, action: 'table.session.opened', targetType: 'TableSession', targetId: session.id });
    const orderingUrl = `${config.clientOrigin}/order?table=${encodeURIComponent(table.qrCodeId)}#session=${token}`;
    res.status(201).json({ session: { id: session.id, expiresAt }, orderingUrl });
  }),
);

router.post(
  '/:id/settle',
  authorize(...managers, 'cashier'),
  validate(schema(z.object({}), z.object({ id }))),
  asyncHandler(async (req, res) => {
    const table = await DiningTable.findById(req.validated.params.id);
    if (!table) throw new AppError('Table not found', 404);
    const closedAt = new Date();
    const session = await TableSession.findOneAndUpdate(
      { table: table._id, status: 'active' },
      { $set: { status: 'settled', closedAt, expiresAt: closedAt } },
      { new: true },
    ) || await TableSession.findOneAndUpdate(
      { table: table._id, status: 'expired' },
      { $set: { status: 'settled', closedAt, expiresAt: closedAt } },
      { new: true },
    );
    if (!session && !['occupied', 'ordering', 'preparing', 'serving', 'payment_pending'].includes(table.status)) {
      throw new AppError('No active dining session exists for this table', 409);
    }
    table.status = 'cleaning';
    await table.save();
    await AuditLog.create({
      actor: req.user.id,
      action: 'table.session.settled',
      targetType: session ? 'TableSession' : 'DiningTable',
      targetId: session?.id || table.id,
    });
    res.json({ table, session: session ? { id: session.id, status: session.status } : null });
  }),
);

router.post(
  '/:id/clean',
  authorize(...managers, 'waiter'),
  validate(schema(z.object({}), z.object({ id }))),
  asyncHandler(async (req, res) => {
    const table = await DiningTable.findById(req.validated.params.id);
    if (!table) throw new AppError('Table not found', 404);
    if (table.status !== 'cleaning') throw new AppError('Only a settled table can be confirmed clean', 409);
    if (req.user.role === 'waiter' && table.assignedWaiter?.toString() !== req.user.id) {
      throw new AppError('This table is not assigned to you', 403);
    }
    table.status = 'available';
    await table.save();
    await AuditLog.create({ actor: req.user.id, action: 'table.cleaned', targetType: 'DiningTable', targetId: table.id });
    res.json({ table });
  }),
);

router.delete(
  '/:id',
  authorize(...managers),
  validate(schema(z.object({}), z.object({ id }))),
  asyncHandler(async (req, res) => {
    const table = await DiningTable.findById(req.validated.params.id);
    if (!table) throw new AppError('Table not found', 404);
    if (await TableSession.exists({ table: table._id, status: 'active', expiresAt: { $gt: new Date() } })) {
      throw new AppError('Settle this table before deleting it', 409);
    }
    await table.deleteOne();
    await AuditLog.create({ actor: req.user.id, action: 'table.deleted', targetType: 'DiningTable', targetId: table.id });
    res.status(204).send();
  }),
);

export default router;
