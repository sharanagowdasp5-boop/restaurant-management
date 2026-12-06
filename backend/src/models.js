import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';

const { Schema, model, models } = mongoose;
const roles = ['customer', 'owner', 'manager', 'waiter', 'chef', 'cashier', 'administrator'];

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: roles, required: true, default: 'customer', index: true },
    status: { type: String, enum: ['pending', 'active', 'suspended'], default: 'pending', index: true },
    phone: { type: String, trim: true, maxlength: 30 },
    googleSubject: { type: String, unique: true, sparse: true, select: false },
    termsAcceptedAt: Date,
    passwordChangedAt: Date,
    ownerApplication: {
      restaurantName: { type: String, trim: true, maxlength: 120 },
      businessAddress: { type: String, trim: true, maxlength: 300 },
      status: { type: String, enum: ['pending', 'approved', 'rejected'] },
      submittedAt: Date,
      reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      reviewedAt: Date,
      reviewNote: { type: String, maxlength: 500 },
    },
  },
  { timestamps: true },
);
userSchema.index({ role: 1, status: 1 });
userSchema.index(
  { phone: 1 },
  { unique: true, partialFilterExpression: { phone: { $type: 'string' } } },
);

const customerSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    preferences: { type: [String], default: [] },
    dietaryNotes: { type: String, maxlength: 500 },
  },
  { timestamps: true },
);

const employeeSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeNumber: { type: String, required: true, unique: true, trim: true },
    jobTitle: { type: String, trim: true, maxlength: 80 },
    hiredAt: Date,
  },
  { timestamps: true },
);

const restaurantSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'primary', immutable: true },
    name: { type: String, required: true, trim: true, maxlength: 120, default: 'DineFlow Restaurant' },
    address: { type: String, trim: true, maxlength: 300, default: '' },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    email: { type: String, lowercase: true, trim: true, maxlength: 254, default: '' },
    currency: { type: String, uppercase: true, minlength: 3, maxlength: 3, default: 'USD' },
    timezone: { type: String, default: 'UTC', maxlength: 80 },
    taxRate: { type: Number, min: 0, max: 1, default: 0 },
  },
  { timestamps: true },
);

const tableSchema = new Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 30 },
    capacity: { type: Number, required: true, min: 1, max: 30 },
    qrCodeId: { type: String, required: true, unique: true, immutable: true, default: () => randomBytes(16).toString('base64url') },
    status: {
      type: String,
      enum: ['available', 'reserved', 'occupied', 'ordering', 'preparing', 'serving', 'payment_pending', 'cleaning', 'out_of_service', 'maintenance'],
      default: 'available',
      index: true,
    },
    location: { type: String, trim: true, maxlength: 80 },
    assignedWaiter: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);
tableSchema.index({ label: 1 }, { unique: true });

const tableSessionSchema = new Schema(
  {
    table: { type: Schema.Types.ObjectId, ref: 'DiningTable', required: true },
    tokenHash: { type: String, required: true, select: false },
    status: { type: String, enum: ['active', 'settled', 'expired'], default: 'active', index: true },
    expiresAt: { type: Date, required: true },
    openedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    closedAt: Date,
  },
  { timestamps: true },
);
tableSessionSchema.index({ table: 1 }, { unique: true, partialFilterExpression: { status: 'active' } });
tableSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const foodCategorySchema = new Schema(
  { name: { type: String, required: true, trim: true, maxlength: 80 }, description: { type: String, maxlength: 300 }, sortOrder: { type: Number, default: 0 } },
  { timestamps: true },
);
foodCategorySchema.index({ name: 1 }, { unique: true });

const foodItemSchema = new Schema(
  {
    category: { type: Schema.Types.ObjectId, ref: 'FoodCategory', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, maxlength: 1000 },
    price: { type: Number, required: true, min: 0 },
    ingredients: [{ type: String, trim: true, maxlength: 80 }],
    allergens: [{ type: String, trim: true, maxlength: 80 }],
    dietaryType: { type: String, enum: ['vegetarian', 'vegan', 'non_vegetarian'], required: true },
    spiceLevel: { type: Number, min: 0, max: 5, default: 0 },
    preparationMinutes: { type: Number, min: 0, max: 600, default: 15 },
    portionSize: { type: String, trim: true, maxlength: 80, default: '' },
    station: { type: String, enum: ['main_kitchen', 'indian_kitchen', 'chinese_kitchen', 'bakery', 'beverages', 'dessert'], default: 'main_kitchen', index: true },
    variants: [{
      name: { type: String, required: true, trim: true, maxlength: 60 },
      priceDelta: { type: Number, required: true, min: 0, max: 100000 },
    }],
    addOns: [{
      name: { type: String, required: true, trim: true, maxlength: 60 },
      price: { type: Number, required: true, min: 0, max: 100000 },
    }],
    imageUrl: { type: String, maxlength: 2048 },
    available: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);
foodItemSchema.index({ category: 1, available: 1 });

const reservationSchema = new Schema(
  {
    customer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    table: { type: Schema.Types.ObjectId, ref: 'DiningTable' },
    startsAt: { type: Date, required: true, index: true },
    partySize: { type: Number, required: true, min: 1, max: 30 },
    status: { type: String, enum: ['requested', 'confirmed', 'seated', 'cancelled', 'completed'], default: 'requested' },
    notes: { type: String, maxlength: 500 },
  },
  { timestamps: true },
);
reservationSchema.index({ table: 1, startsAt: 1, status: 1 });

const auditLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true, maxlength: 100 },
    targetType: { type: String, required: true, maxlength: 80 },
    targetId: { type: Schema.Types.ObjectId },
    details: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

export const User = models.User || model('User', userSchema);
export const Customer = models.Customer || model('Customer', customerSchema);
export const Employee = models.Employee || model('Employee', employeeSchema);
export const Restaurant = models.Restaurant || model('Restaurant', restaurantSchema);
export const DiningTable = models.DiningTable || model('DiningTable', tableSchema);
export const TableSession = models.TableSession || model('TableSession', tableSessionSchema);
export const FoodCategory = models.FoodCategory || model('FoodCategory', foodCategorySchema);
export const FoodItem = models.FoodItem || model('FoodItem', foodItemSchema);
export const Reservation = models.Reservation || model('Reservation', reservationSchema);
export const AuditLog = models.AuditLog || model('AuditLog', auditLogSchema);

const diningRequestSchema = new Schema(
  {
    table: { type: Schema.Types.ObjectId, ref: 'DiningTable', required: true, index: true },
    tableSession: { type: Schema.Types.ObjectId, ref: 'TableSession', required: true, index: true },
    type: {
      type: String,
      enum: ['call_waiter', 'drinking_water', 'extra_plates', 'extra_cutlery', 'tissue', 'request_menu', 'assistance', 'request_manager', 'food_complaint', 'bill_request'],
      required: true,
    },
    details: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: ['pending', 'accepted', 'in_progress', 'completed', 'escalated'], default: 'pending', index: true },
    acceptedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    escalatedAt: Date,
  },
  { timestamps: true },
);
diningRequestSchema.index({ status: 1, createdAt: 1 });
export const DiningRequest = models.DiningRequest || model('DiningRequest', diningRequestSchema);
export { roles };
