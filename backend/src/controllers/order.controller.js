import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { DiningTable } from '../models.js';
import { asyncHandler, AppError } from '../utils/errors.js';

export const createOrder = asyncHandler(async (req, res) => {
  const items = [];
  for (const requested of req.body.items || []) {
    const menuItem = await MenuItem.findById(requested.menuItem);
    if (!menuItem || !menuItem.available) throw new AppError('One or more menu items are unavailable', 400);
    items.push({
      menuItem: menuItem.id,
      name: menuItem.name,
      quantity: requested.quantity,
      price: menuItem.price,
    });
  }
  if (!items.length) throw new AppError('At least one order item is required', 400);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const order = await Order.create({ customer: req.user.id, items, total });
  res.status(201).json({ order });
});

export const listOrders = asyncHandler(async (req, res) => {
  const staffRoles = ['administrator', 'owner', 'manager', 'cashier', 'waiter', 'chef'];
  let filter = staffRoles.includes(req.user.role) ? {} : { customer: req.user.id };
  if (req.user.role === 'waiter') {
    const assigned = await DiningTable.find({ assignedWaiter: req.user.id }).select('_id');
    filter = { table: { $in: assigned.map((table) => table._id) } };
  }
  const orders = await Order.find(filter).populate('customer', 'name email').populate('table', 'label').sort({ createdAt: -1 });
  res.json({ orders });
});

const orderTransitions = {
  pending: ['approved', 'rejected', 'cancelled'],
  approved: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['served'],
  served: ['completed'],
  refund_pending: ['refunded'],
};

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.validated.body;
  const order = await Order.findById(req.validated.params.id);
  if (!order) throw new AppError('Order not found', 404);
  if (req.user.role === 'waiter' && (!order.table || !(await DiningTable.exists({ _id: order.table, assignedWaiter: req.user.id })))) {
    throw new AppError('This order is not assigned to you', 403);
  }
  const managerRoles = ['administrator', 'owner', 'manager'];
  const allowed = req.user.role === 'chef'
    ? ['preparing', 'ready'].includes(status)
    : req.user.role === 'cashier'
      ? ['served', 'completed', 'refund_pending', 'refunded'].includes(status)
      : ['administrator', 'owner', 'manager', 'waiter'].includes(req.user.role);
  if (!allowed) throw new AppError('Your role cannot update this order status', 403);
  if (!orderTransitions[order.status]?.includes(status)
    && !(status === 'refund_pending' && managerRoles.includes(req.user.role) && ['completed', 'served'].includes(order.status))) {
    throw new AppError(`Order cannot move from ${order.status} to ${status}`, 409);
  }
  order.status = status;
  await order.save();
  if (order.table) {
    const tableStatus = status === 'approved' ? 'preparing'
      : status === 'ready' || status === 'served' ? 'serving'
        : status === 'refund_pending' ? 'payment_pending' : undefined;
    if (tableStatus) await DiningTable.updateOne({ _id: order.table }, { $set: { status: tableStatus } });
  }
  res.json({ order });
});

export const applyOrderDiscount = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.validated.params.id);
  if (!order) throw new AppError('Order not found', 404);
  if (['completed', 'refunded'].includes(order.status)) throw new AppError('A completed or refunded order cannot be discounted', 409);
  const discountAmount = Math.round(req.validated.body.amount * 100) / 100;
  if (discountAmount > order.subtotal) throw new AppError('Discount cannot exceed the order subtotal', 400);
  order.discountAmount = discountAmount;
  order.total = Math.round((order.subtotal + order.taxAmount - discountAmount) * 100) / 100;
  await order.save();
  res.json({ order });
});

export const listKitchenOrders = asyncHandler(async (req, res) => {
  const station = req.validated.query.station;
  const orders = await Order.find({ status: { $in: ['approved', 'preparing'] } })
    .populate('table', 'label')
    .sort({ createdAt: 1 });
  const result = orders.map((order) => {
    const plain = order.toObject();
    plain.stationItems = plain.items.filter((item) => item.station === station);
    return plain;
  }).filter((order) => order.stationItems.length);
  res.json({ orders: result });
});

export const updateKitchenItem = asyncHandler(async (req, res) => {
  const { status } = req.validated.body;
  const order = await Order.findOne({
    _id: req.validated.params.id,
    status: { $in: ['approved', 'preparing'] },
  });
  if (!order) throw new AppError('Kitchen order not found or not approved', 404);
  const item = order.items.id(req.validated.params.itemId);
  if (!item) throw new AppError('Order item not found', 404);
  if (item.station !== req.validated.body.station) throw new AppError('This item belongs to another kitchen station', 403);
  const transitions = { new: ['accepted'], accepted: ['preparing'], preparing: ['ready'] };
  if (!transitions[item.preparationStatus]?.includes(status)) {
    throw new AppError(`Kitchen item cannot move from ${item.preparationStatus} to ${status}`, 409);
  }
  item.preparationStatus = status;
  if (status === 'preparing' && order.status === 'approved') order.status = 'preparing';
  if (status === 'ready' && order.items.every((orderItem) => orderItem.preparationStatus === 'ready')) {
    order.status = 'ready';
  }
  await order.save();
  if (order.status === 'ready' && order.table) {
    await DiningTable.updateOne({ _id: order.table }, { $set: { status: 'serving' } });
  }
  res.json({ order });
});
