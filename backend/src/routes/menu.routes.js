import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.js';
import {
  createMenuCategory,
  createMenuItem,
  deleteMenuCategory,
  deleteMenuItem,
  listManageMenuItems,
  listMenuCategories,
  listMenuItems,
  updateMenuCategory,
  updateMenuItem,
} from '../controllers/menu.controller.js';

const router = Router();
const id = z.string().regex(/^[a-f\d]{24}$/i);
const empty = z.object({});
const requestSchema = (body = empty, params = empty, query = empty) => z.object({ body, params, query });
const choice = z.object({
  name: z.string().trim().min(1).max(60),
  price: z.coerce.number().finite().min(0).max(100000),
});
const itemFields = {
  category: id,
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional(),
  price: z.coerce.number().finite().min(0).max(100000),
  ingredients: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  allergens: z.array(z.string().trim().min(1).max(80)).max(30).optional(),
  dietaryType: z.enum(['vegetarian', 'vegan', 'non_vegetarian']),
  spiceLevel: z.coerce.number().int().min(0).max(5).optional(),
  preparationMinutes: z.coerce.number().int().min(0).max(600).optional(),
  portionSize: z.string().trim().max(80).optional(),
  station: z.enum(['main_kitchen', 'indian_kitchen', 'chinese_kitchen', 'bakery', 'beverages', 'dessert']).optional(),
  variants: z.array(z.object({
    name: z.string().trim().min(1).max(60),
    priceDelta: z.coerce.number().finite().min(0).max(100000),
  })).max(20).optional(),
  addOns: z.array(choice).max(30).optional(),
  imageUrl: z.union([
    z.string().url().max(2048).refine((value) => /^https?:\/\//i.test(value), 'Image URL must use HTTP or HTTPS'),
    z.literal(''),
  ]).optional(),
  available: z.boolean().optional(),
};
const itemQuery = z.object({
  category: id.optional(),
  dietaryType: z.enum(['vegetarian', 'vegan', 'non_vegetarian']).optional(),
  q: z.string().trim().max(80).optional(),
});
const categoryFields = {
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).optional(),
  sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
};

router.get('/categories', validate(requestSchema()), listMenuCategories);
router.get('/', validate(requestSchema(empty, empty, itemQuery)), listMenuItems);

router.get(
  '/manage',
  authenticate,
  authorize('administrator', 'owner', 'manager'),
  validate(requestSchema(empty, empty, itemQuery)),
  listManageMenuItems,
);

router.post(
  '/categories',
  authenticate,
  authorize('administrator', 'owner', 'manager'),
  validate(requestSchema(z.object(categoryFields))),
  createMenuCategory,
);
router.patch(
  '/categories/:id',
  authenticate,
  authorize('administrator', 'owner', 'manager'),
  validate(requestSchema(z.object({
    name: categoryFields.name.optional(),
    description: categoryFields.description,
    sortOrder: categoryFields.sortOrder,
  }).refine((body) => Object.keys(body).length > 0, 'At least one field is required'), z.object({ id }))),
  updateMenuCategory,
);
router.delete(
  '/categories/:id',
  authenticate,
  authorize('administrator', 'owner', 'manager'),
  validate(requestSchema(empty, z.object({ id }))),
  deleteMenuCategory,
);

router.post(
  '/',
  authenticate,
  authorize('administrator', 'owner', 'manager'),
  validate(requestSchema(z.object(itemFields))),
  createMenuItem,
);
router.patch(
  '/:id',
  authenticate,
  authorize('administrator', 'owner', 'manager'),
  validate(requestSchema(z.object({
    category: itemFields.category.optional(),
    name: itemFields.name.optional(),
    description: itemFields.description,
    price: itemFields.price.optional(),
    ingredients: itemFields.ingredients,
    allergens: itemFields.allergens,
    dietaryType: itemFields.dietaryType.optional(),
    spiceLevel: itemFields.spiceLevel,
    preparationMinutes: itemFields.preparationMinutes,
    portionSize: itemFields.portionSize,
    station: itemFields.station,
    variants: itemFields.variants,
    addOns: itemFields.addOns,
    imageUrl: itemFields.imageUrl,
    available: itemFields.available,
  }).refine((body) => Object.keys(body).length > 0, 'At least one field is required'), z.object({ id }))),
  updateMenuItem,
);
router.delete(
  '/:id',
  authenticate,
  authorize('administrator', 'owner', 'manager'),
  validate(requestSchema(empty, z.object({ id }))),
  deleteMenuItem,
);

export default router;
