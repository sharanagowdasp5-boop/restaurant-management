import { demoMenu } from '../constants/mockData';

const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const demoCategories = [...new Set(demoMenu.map((item) => item.category))].map((name) => ({
  _id: slug(name),
  name,
  description: `Fresh dishes from ${name.toLowerCase()}`,
}));

const mockItems = demoMenu.map((item, index) => ({
  _id: item.id,
  name: item.name,
  description: item.description,
  price: item.price,
  imageUrl: item.image,
  category: { _id: slug(item.category), name: item.category },
  dietaryType: item.dietary.toLowerCase().replace(/\s+/g, '_'),
  preparationMinutes: 12 + index * 3,
  spiceLevel: index % 3,
  ingredients: [],
  allergens: [],
}));

export const mockMenuService = {
  categories: () => structuredClone(demoCategories),
  list: ({ q, category, dietaryType } = {}) => {
    const query = String(q || '').trim().toLowerCase();
    return structuredClone(mockItems.filter((item) => (
      (!category || item.category._id === category)
      && (!dietaryType || item.dietaryType === dietaryType)
      && (!query || `${item.name} ${item.description}`.toLowerCase().includes(query))
    )));
  },
};
