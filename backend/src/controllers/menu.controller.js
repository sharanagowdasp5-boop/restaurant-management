import { FoodCategory } from '../models.js';
import { MenuItem } from '../models/MenuItem.js';
import { asyncHandler, AppError } from '../utils/errors.js';

const categoryFields = 'name description sortOrder';

export const listMenuCategories = asyncHandler(async (_req, res) => {
  const categories = await FoodCategory.find().select(categoryFields).sort({ sortOrder: 1, name: 1 });
  res.json({ categories });
});

export const listMenuItems = asyncHandler(async (req, res) => {
  const { category, dietaryType, q } = req.validated.query;
  const filter = { available: true };
  if (category) filter.category = category;
  if (dietaryType) filter.dietaryType = dietaryType;
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } },
    ];
  }
  const items = await MenuItem.find(filter).populate('category', categoryFields).sort({ name: 1 });
  res.json({ items });
});

export const listManageMenuItems = asyncHandler(async (req, res) => {
  const { category, dietaryType, q } = req.validated.query;
  const filter = {};
  if (category) filter.category = category;
  if (dietaryType) filter.dietaryType = dietaryType;
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { name: { $regex: escaped, $options: 'i' } },
      { description: { $regex: escaped, $options: 'i' } },
    ];
  }
  const items = await MenuItem.find(filter).populate('category', categoryFields).sort({ name: 1 });
  res.json({ items });
});

export const createMenuCategory = asyncHandler(async (req, res) => {
  const category = await FoodCategory.create(req.validated.body);
  res.status(201).json({ category });
});

export const updateMenuCategory = asyncHandler(async (req, res) => {
  const category = await FoodCategory.findByIdAndUpdate(
    req.validated.params.id,
    req.validated.body,
    { new: true, runValidators: true },
  );
  if (!category) throw new AppError('Menu category not found', 404);
  res.json({ category });
});

export const deleteMenuCategory = asyncHandler(async (req, res) => {
  const category = await FoodCategory.findById(req.validated.params.id);
  if (!category) throw new AppError('Menu category not found', 404);
  if (await MenuItem.exists({ category: category.id })) {
    throw new AppError('Move or remove this category’s menu items before deleting it', 409);
  }
  await category.deleteOne();
  res.status(204).send();
});

export const createMenuItem = asyncHandler(async (req, res) => {
  const category = await FoodCategory.exists({ _id: req.validated.body.category });
  if (!category) throw new AppError('Menu category not found', 400);
  const item = await MenuItem.create(req.validated.body);
  await item.populate('category', categoryFields);
  res.status(201).json({ item });
});

export const updateMenuItem = asyncHandler(async (req, res) => {
  const { category } = req.validated.body;
  if (category && !(await FoodCategory.exists({ _id: category }))) {
    throw new AppError('Menu category not found', 400);
  }
  const item = await MenuItem.findByIdAndUpdate(
    req.validated.params.id,
    req.validated.body,
    { new: true, runValidators: true },
  ).populate('category', categoryFields);
  if (!item) throw new AppError('Menu item not found', 404);
  res.json({ item });
});

export const deleteMenuItem = asyncHandler(async (req, res) => {
  const item = await MenuItem.findByIdAndDelete(req.validated.params.id);
  if (!item) throw new AppError('Menu item not found', 404);
  res.status(204).send();
});
