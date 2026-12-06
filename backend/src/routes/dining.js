import { Router } from 'express';
import { z } from 'zod';
import { DiningRequest, DiningTable, FoodCategory, FoodItem, Restaurant } from '../models.js';
import { Order } from '../models/Order.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { requireTableSession } from '../middleware/table-session.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler, AppError } from '../utils/errors.js';

const router = Router();
const empty = z.object({});
const orderId = z.string().regex(/^[a-f\d]{24}$/i);
const stations = ['main_kitchen', 'indian_kitchen', 'chinese_kitchen', 'bakery', 'beverages', 'dessert'];
const requestTypes = ['call_waiter', 'drinking_water', 'extra_plates', 'extra_cutlery', 'tissue', 'request_menu', 'assistance', 'request_manager', 'food_complaint', 'bill_request'];

router.get('/menu', requireTableSession, asyncHandler(async (req, res) => {
  const [table, restaurant, categories, items] = await Promise.all([
    DiningTable.findById(req.tableSession.table).select('label capacity'),
    Restaurant.findOne({ key: 'primary' }),
    FoodCategory.find().select('name description sortOrder').sort({ sortOrder: 1, name: 1 }),
    FoodItem.find({ available: true }).populate('category', 'name description sortOrder').sort({ name: 1 }),
  ]);
  if (!table) throw new AppError('The table for this session no longer exists', 404);
  res.json({
    table: { id: table.id, label: table.label, capacity: table.capacity },
    restaurant: restaurant ? { name: restaurant.name, currency: restaurant.currency, taxRate: restaurant.taxRate } : null,
    categories,
    items,
    expiresAt: req.tableSession.expiresAt,
  });
}));

router.post(
  '/orders',
  requireTableSession,
  validate(z.object({
    body: z.object({
      items: z.array(z.object({
        menuItem: orderId,
        quantity: z.number().int().min(1).max(99),
        variant: z.string().trim().max(60).optional(),
        addOns: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
        specialInstructions: z.string().trim().max(300).optional(),
      })).min(1).max(40),
      specialInstructions: z.string().trim().max(500).optional(),
    }),
    params: empty,
    query: empty,
  })),
  asyncHandler(async (req, res) => {
    const key = req.get('idempotency-key');
    if (!key || key.length > 100) throw new AppError('A valid Idempotency-Key header is required', 400);
    const existing = await Order.findOne({ tableSession: req.tableSession._id, idempotencyKey: key });
    if (existing) {
      res.status(200).json({ order: existing, duplicate: true });
      return;
    }

    const requestedIds = [...new Set(req.validated.body.items.map((item) => item.menuItem))];
    const menuItems = await FoodItem.find({ _id: { $in: requestedIds }, available: true });
    const byId = new Map(menuItems.map((item) => [String(item._id), item]));
    if (byId.size !== requestedIds.length) throw new AppError('One or more menu items are unavailable', 409);

    const items = req.validated.body.items.map((requested) => {
      const menuItem = byId.get(requested.menuItem);
      const variant = requested.variant
        ? menuItem.variants.find((choice) => choice.name === requested.variant)
        : null;
      if (requested.variant && !variant) throw new AppError(`${menuItem.name} has an invalid portion selection`, 400);
      const selectedAddOns = requested.addOns || [];
      if (new Set(selectedAddOns).size !== selectedAddOns.length) {
        throw new AppError(`${menuItem.name} contains a duplicate add-on`, 400);
      }
      const addOns = selectedAddOns.map((name) => {
        const choice = menuItem.addOns.find((option) => option.name === name);
        if (!choice) throw new AppError(`${menuItem.name} has an invalid add-on`, 400);
        return choice;
      });
      const customizations = [
        ...(variant ? [variant.name] : []),
        ...addOns.map((choice) => choice.name),
      ];
      const unitPrice = menuItem.price + (variant?.priceDelta || 0) + addOns.reduce((sum, choice) => sum + choice.price, 0);
      return {
        menuItem: menuItem._id,
        name: menuItem.name,
        quantity: requested.quantity,
        price: Math.round(unitPrice * 100) / 100,
        customizations,
        allergens: menuItem.allergens,
        specialInstructions: requested.specialInstructions || '',
        station: menuItem.station,
      };
    });

    const subtotal = Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100) / 100;
    const restaurant = await Restaurant.findOne({ key: 'primary' }).select('taxRate currency');
    const taxAmount = Math.round(subtotal * (restaurant?.taxRate || 0) * 100) / 100;
    let order;
    try {
      order = await Order.create({
        table: req.tableSession.table,
        tableSession: req.tableSession._id,
        idempotencyKey: key,
        items,
        subtotal,
        taxAmount,
        discountAmount: 0,
        total: Math.round((subtotal + taxAmount) * 100) / 100,
        currency: restaurant?.currency || 'USD',
        specialInstructions: req.validated.body.specialInstructions || '',
        status: 'pending',
      });
    } catch (error) {
      if (error?.code !== 11000) throw error;
      order = await Order.findOne({ tableSession: req.tableSession._id, idempotencyKey: key });
      if (!order) throw error;
      res.status(200).json({ order, duplicate: true });
      return;
    }
    await DiningTable.updateOne({ _id: req.tableSession.table, status: { $nin: ['cleaning', 'out_of_service', 'maintenance'] } }, { $set: { status: 'ordering' } });
    res.status(201).json({ order, duplicate: false });
  }),
);

router.get('/orders/:id', requireTableSession, validate(z.object({ body: empty, params: z.object({ id: orderId }), query: empty })), asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.validated.params.id, tableSession: req.tableSession._id });
  if (!order) throw new AppError('Order not found for this table session', 404);
  res.json({ order });
}));

router.post(
  '/requests',
  requireTableSession,
  validate(z.object({
    body: z.object({
      type: z.enum(requestTypes),
      details: z.string().trim().max(500).optional(),
    }),
    params: empty,
    query: empty,
  })),
  asyncHandler(async (req, res) => {
    const request = await DiningRequest.create({
      table: req.tableSession.table,
      tableSession: req.tableSession._id,
      ...req.validated.body,
    });
    res.status(201).json({ request });
  }),
);

const staffRoles = ['administrator', 'owner', 'manager', 'waiter', 'chef', 'cashier'];
router.get(
  '/requests',
  authenticate,
  authorize(...staffRoles),
  asyncHandler(async (req, res) => {
    const olderThan = new Date(Date.now() - 2 * 60_000);
    await DiningRequest.updateMany(
      { status: 'pending', createdAt: { $lte: olderThan } },
      { $set: { status: 'escalated', escalatedAt: new Date() } },
    );
    const filter = {};
    if (req.user.role === 'waiter') {
      const assigned = await DiningTable.find({ assignedWaiter: req.user.id }).select('_id');
      filter.table = { $in: assigned.map((table) => table._id) };
      filter.status = { $in: ['pending', 'accepted', 'in_progress', 'escalated'] };
    }
    const requests = await DiningRequest.find(filter).populate('table', 'label').sort({ createdAt: -1 }).limit(200);
    res.json({ requests });
  }),
);

router.patch(
  '/requests/:id',
  authenticate,
  authorize(...staffRoles),
  validate(z.object({
    body: z.object({ status: z.enum(['accepted', 'in_progress', 'completed']) }),
    params: z.object({ id: orderId }),
    query: empty,
  })),
  asyncHandler(async (req, res) => {
    const { status } = req.validated.body;
    if (req.user.role === 'waiter') {
      const current = await DiningRequest.findById(req.validated.params.id).select('table');
      if (!current || !(await DiningTable.exists({ _id: current.table, assignedWaiter: req.user.id }))) {
        throw new AppError('This request is not assigned to you', 403);
      }
    }
    const request = await DiningRequest.findOneAndUpdate(
      { _id: req.validated.params.id, status: { $in: ['pending', 'escalated', 'accepted', 'in_progress'] } },
      { $set: { status, acceptedBy: req.user.id } },
      { new: true },
    ).populate('table', 'label');
    if (!request) throw new AppError('Request not found or already completed', 404);
    res.json({ request });
  }),
);

router.get('/stations', authenticate, authorize('administrator', 'owner', 'manager', 'chef'), (_req, res) => {
  res.json({ stations });
});

export default router;
