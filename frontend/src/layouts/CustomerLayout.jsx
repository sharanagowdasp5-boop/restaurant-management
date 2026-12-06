import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ArrowLeft, CircleUserRound, ClipboardList, Home, LogOut, Menu as MenuIcon, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { Brand } from '../components/Shell';
import { Button } from '../components/common/Button';
import { roleRoutes } from '../routes/roleRoutes';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { getErrorMessage } from '../services/apiClient';
import { useCart } from '../context/CartContext';

export function CustomerLayout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const signOut = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };
  return <div className="ui-customer-shell">
    <header className="ui-customer-header"><button className="ui-icon-button ui-mobile-menu" type="button" aria-label="Toggle customer navigation" title="Toggle customer navigation" onClick={() => setMobileOpen((value) => !value)}><MenuIcon size={20} /></button><Brand /><div className="ui-customer-header-actions"><span className="ui-customer-greeting">A lovely table is waiting, {user.name?.split(' ')[0]}.</span><NavLink className="ui-icon-button ui-customer-cart-action" to="/customer/cart" aria-label={`Cart, ${count} items`} title="Open cart"><ShoppingBag size={19} />{count > 0 && <span key={count} className="ui-cart-badge">{count}</span>}</NavLink><NavLink className="ui-customer-profile" to="/customer/profile" aria-label="Open profile" title="My profile"><CircleUserRound size={20} /><span>Profile</span></NavLink><Button className="ui-customer-signout" variant="subtle" size="small" type="button" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={16} /><span>Sign out</span></Button></div></header>
    {mobileOpen && <button type="button" className="ui-mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <div className={`ui-customer-frame${mobileOpen ? ' mobile-nav-open' : ''}`}>
      <aside className="ui-customer-sidebar">
        <NavLink to="/dashboard" className="ui-customer-back"><ArrowLeft size={15} />Account overview</NavLink>
        {Object.entries(roleRoutes.customer.reduce((groups, route) => {
          groups[route.group] = [...(groups[route.group] || []), route];
          return groups;
        }, {})).map(([group, routes]) => <section key={group}><span>{group}</span>{routes.map((route) => <NavLink key={route.path} to={route.path} end={route.path === '/customer'} onClick={() => setMobileOpen(false)} className={({ isActive }) => `ui-customer-link${isActive ? ' active' : ''}`}>{route.label}</NavLink>)}</section>)}
      </aside>
      <main className="ui-customer-main"><Outlet /></main>
    </div>
    <nav className="ui-customer-bottom-nav" aria-label="Customer quick navigation">
      <NavLink to="/customer" end onClick={() => setMobileOpen(false)}><Home size={21} /><span>Home</span></NavLink>
      <NavLink to="/customer/menu" onClick={() => setMobileOpen(false)}><UtensilsCrossed size={21} /><span>Menu</span></NavLink>
      <NavLink to="/customer/cart" onClick={() => setMobileOpen(false)} aria-label={`Cart, ${count} items`}><span className="ui-bottom-cart-icon"><ShoppingBag size={21} />{count > 0 && <i key={count}>{count}</i>}</span><span>Cart</span></NavLink>
      <NavLink to="/customer/orders" onClick={() => setMobileOpen(false)}><ClipboardList size={21} /><span>Orders</span></NavLink>
      <NavLink to="/customer/profile" onClick={() => setMobileOpen(false)}><CircleUserRound size={21} /><span>Profile</span></NavLink>
    </nav>
  </div>;
}
