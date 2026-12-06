import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { createOrder, listOrders } from '../controllers/order.controller.js';

const router = Router();

router.use(authenticate);
router.get('/', listOrders);
router.post('/', createOrder);

export default router;
