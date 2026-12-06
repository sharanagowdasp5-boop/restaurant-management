import { ArrowRight, Clock3 } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

export function OrderCard({ order, onOpen }) {
  return <article className="ui-order-card">
    <div className="ui-order-card-head"><strong>{order.id}</strong><StatusBadge value={order.status} /></div>
    <p>{order.guest || 'Guest'} · {order.table || 'Takeaway'}</p>
    <div className="ui-order-card-foot"><span><Clock3 size={14} /> {order.placed || order.time || 'Today'}</span><strong>{order.total || order.amount}</strong>
      {onOpen && <button type="button" aria-label={`View ${order.id}`} onClick={() => onOpen(order)}><ArrowRight size={15} /></button>}
    </div>
  </article>;
}
