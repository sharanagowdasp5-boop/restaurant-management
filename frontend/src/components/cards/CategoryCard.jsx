import { ArrowRight, Utensils } from 'lucide-react';

export function CategoryCard({ category, selected = false, onSelect }) {
  return <button className={`ui-category-card${selected ? ' selected' : ''}`} type="button" onClick={() => onSelect(category)}>
    <span className="ui-category-icon">{category.icon || <Utensils size={18} />}</span><span><strong>{category.name}</strong><small>{category.count || 0} {category.count === 1 ? 'dish' : 'dishes'}</small></span><ArrowRight size={16} />
  </button>;
}
