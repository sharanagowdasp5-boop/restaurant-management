import { useState } from 'react';
import { ArrowUpRight, Heart, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../common/Button';

export function FoodCard({ item, onAdd, favorite = false, onFavorite }) {
  const [imageFailed, setImageFailed] = useState(false);
  return <article className="ui-food-card">
    <Link to={`/food/${item.id}`} className="ui-food-image">
      {!imageFailed && item.image ? <img src={item.image} alt={item.name} loading="lazy" onError={() => setImageFailed(true)} /> : <span className="ui-food-fallback">Fresh from our kitchen</span>}
      <span className="ui-food-tag">{item.category}</span>
    </Link>
    <div className="ui-food-copy"><div><h3><Link to={`/food/${item.id}`}>{item.name}</Link></h3><strong>${Number(item.price).toFixed(2)}</strong></div><p>{item.description}</p><small>{item.dietary}</small>
      <div className="ui-food-actions"><Button type="button" size="small" onClick={() => onAdd?.(item)}><Plus size={15} /> Add to cart</Button>
        {onFavorite && <button className={`ui-icon-button${favorite ? ' is-favorite' : ''}`} type="button" aria-label={favorite ? `Remove ${item.name} from favorites` : `Add ${item.name} to favorites`} onClick={() => onFavorite(item)}><Heart size={17} fill={favorite ? 'currentColor' : 'none'} /></button>}
        <Link className="ui-food-details" to={`/food/${item.id}`} aria-label={`View ${item.name}`}><ArrowUpRight size={17} /></Link>
      </div>
    </div>
  </article>;
}
