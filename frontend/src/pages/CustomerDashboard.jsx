import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ClipboardList, LogOut, ShieldCheck, UserRound, UtensilsCrossed } from 'lucide-react';
import { Brand } from '../components/Shell';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { api, getErrorMessage } from '../lib/api';

export function CustomerDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [profile, setProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/users/me'), api.get('/orders')])
      .then(([profileResponse, orderResponse]) => {
        if (!active) return;
        setProfile(profileResponse.data.user);
        setOrders(orderResponse.data.orders);
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const signOut = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };

  return <main className="customer-dashboard">
    <header className="customer-nav">
      <Brand />
      <nav aria-label="Customer navigation">
        <Link to="/menu">Menu</Link>
        <Link to="/customer"><UtensilsCrossed size={15} /> Dining hub</Link>
        <button type="button" onClick={signOut}><LogOut size={15} /> Sign out</button>
      </nav>
    </header>
    <div className="customer-content">
      <div className="customer-heading">
        <div><span className="eyebrow">YOUR DINEFLOW ACCOUNT</span><h1>Welcome back, {user.name?.split(' ')[0]}.</h1><p>Your account details and recent orders, together in one place.</p></div>
        <span className="customer-heading-icon"><UserRound size={23} /></span>
      </div>
      {error && <div className="form-error" role="alert">{error}</div>}
      {loading ? <div className="customer-skeleton"><span /><span /><span /></div> : <div className="customer-panels">
        <section className="customer-card customer-profile">
          <div className="customer-card-title"><span className="feature-icon"><UserRound size={19} /></span><div><h2>Account profile</h2><p>Your DineFlow account details</p></div></div>
          <dl><div><dt>Name</dt><dd>{profile.name}</dd></div><div><dt>Email</dt><dd>{profile.email}</dd></div><div><dt>Mobile number</dt><dd>{profile.phone || 'Not provided'}</dd></div></dl>
          <div className="customer-security-note"><ShieldCheck size={16} /> Passwords and account roles are managed securely by DineFlow.</div>
        </section>
        <section className="customer-card customer-orders">
          <div className="customer-card-title"><span className="feature-icon feature-icon-warm"><ClipboardList size={19} /></span><div><h2>Recent orders</h2><p>{orders.length} {orders.length === 1 ? 'order' : 'orders'} on this account</p></div></div>
          {orders.length ? <div className="customer-order-list">{orders.slice(0, 5).map((order) => <article className="customer-order-row" key={order._id}>
            <span><strong>Order {order._id.slice(-6).toUpperCase()}</strong><small>{new Date(order.createdAt).toLocaleDateString()}</small></span>
            <span className={`status-pill status-${order.status}`}>{order.status}</span>
            <strong>USD {Number(order.total).toFixed(2)}</strong>
          </article>)}</div> : <div className="customer-empty"><ClipboardList size={24} /><strong>Your order history is clear.</strong><span>When you place an order, its progress will appear here.</span><Link className="text-link" to="/menu">Explore the menu <ArrowRight size={15} /></Link></div>}
        </section>
      </div>}
    </div>
  </main>;
}
