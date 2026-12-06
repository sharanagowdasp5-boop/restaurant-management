import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

const labels = {
  workspace: 'Workspace', customer: 'Customer', reservations: 'Reservations', inventory: 'Inventory',
  kitchen: 'Kitchen', cashier: 'Cashier', admin: 'Administration', waiter: 'Floor service',
};

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const parts = pathname.split('/').filter(Boolean);
  return <nav className="ui-breadcrumbs" aria-label="Breadcrumb">
    <Link to="/workspace" aria-label="Workspace"><Home size={14} /></Link>
    {parts.slice(1).map((part, index) => {
      const path = `/${parts.slice(0, index + 2).join('/')}`;
      const label = labels[part] || part.split('-').map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');
      return <span key={path}><ChevronRight size={13} /><Link to={path}>{label}</Link></span>;
    })}
  </nav>;
}
