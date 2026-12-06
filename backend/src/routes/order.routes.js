import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
  createOrder,
  applyOrderDiscount,
  listKitchenOrders,
  listOrders,
  updateKitchenItem,
  updateOrderStatus,
} from '../controllers/order.controller.js';

const router = Router();
const empty = z.object({});
const orderId = z.string().regex(/^[a-f\d]{24}$/i);
const stations = ['main_kitchen', 'indian_kitchen', 'chinese_kitchen', 'bakery', 'beverages', 'dessert'];

router.use(authenticate);
router.get('/', listOrders);
router.post('/', authorize('administrator', 'owner', 'manager', 'waiter', 'cashier'), createOrder);
router.get(
  '/kitchen',
  authorize('administrator', 'owner', 'manager', 'chef'),
  validate(z.object({ body: empty, params: empty, query: z.object({ station: z.enum(stations) }) })),
  listKitchenOrders,
);
router.patch(
  '/:id/status',
  authorize('administrator', 'owner', 'manager', 'waiter', 'chef', 'cashier'),
  validate(z.object({
    body: z.object({ status: z.enum(['approved', 'preparing', 'ready', 'served', 'completed', 'cancelled', 'rejected', 'refund_pending', 'refunded']) }),
    params: z.object({ id: orderId }),
    query: empty,
  })),
  updateOrderStatus,
);
router.patch(
  '/:id/discount',
  authorize('administrator', 'owner', 'manager', 'cashier'),
  validate(z.object({
    body: z.object({ amount: z.number().finite().min(0).max(100000) }),
    params: z.object({ id: orderId }),
    query: empty,
  })),
  applyOrderDiscount,
);
router.patch(
  '/:id/items/:itemId/preparation',
  authorize('administrator', 'owner', 'manager', 'chef'),
  validate(z.object({
    body: z.object({
      status: z.enum(['accepted', 'preparing', 'ready']),
      station: z.enum(stations),
    }),
    params: z.object({ id: orderId, itemId: orderId }),
    query: empty,
  })),
  updateKitchenItem,
);

export default router;
