import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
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
  const filter = staffRoles.includes(req.user.role) ? {} : { customer: req.user.id };
  const orders = await Order.find(filter).populate('customer', 'name email').sort({ createdAt: -1 });
  res.json({ orders });
});
