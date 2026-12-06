import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodItem', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    quantity: { type: Number, required: true, min: 1, max: 99 },
    price: { type: Number, required: true, min: 0 },
    customizations: [{ type: String, trim: true, maxlength: 100 }],
    allergens: [{ type: String, trim: true, maxlength: 80 }],
    specialInstructions: { type: String, trim: true, maxlength: 300, default: '' },
    station: { type: String, enum: ['main_kitchen', 'indian_kitchen', 'chinese_kitchen', 'bakery', 'beverages', 'dessert'], default: 'main_kitchen' },
    preparationStatus: { type: String, enum: ['new', 'accepted', 'preparing', 'ready'], default: 'new' },
  },
  { _id: true },
);

const orderSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    table: { type: mongoose.Schema.Types.ObjectId, ref: 'DiningTable', index: true },
    tableSession: { type: mongoose.Schema.Types.ObjectId, ref: 'TableSession', index: true },
    idempotencyKey: { type: String, trim: true, maxlength: 100 },
    orderNumber: { type: String, required: true, unique: true, default: () => `DF-${Date.now().toString(36).toUpperCase()}-${randomBytes(6).toString('hex').toUpperCase()}` },
    currency: { type: String, uppercase: true, minlength: 3, maxlength: 3, default: 'USD' },
    items: { type: [orderItemSchema], required: true, validate: (value) => value.length > 0 },
    subtotal: { type: Number, required: true, min: 0, default: 0 },
    taxAmount: { type: Number, required: true, min: 0, default: 0 },
    discountAmount: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    specialInstructions: { type: String, trim: true, maxlength: 500, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'confirmed', 'preparing', 'ready', 'served', 'completed', 'cancelled', 'rejected', 'refund_pending', 'refunded'],
      default: 'pending',
      index: true,
    },
  },
  { timestamps: true },
);
orderSchema.index({ tableSession: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });

export const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);
