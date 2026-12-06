import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Clock3, Minus, Plus, ShoppingBag, Trash2, UserRound } from 'lucide-react';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { api, getErrorMessage } from '../../lib/api';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../components/Toast';
import { Button } from '../../components/common/Button';
import { Input, Select, Textarea } from '../../components/forms/Controls';
import { ChartCard } from '../../components/cards/ChartCard';
import { OrderCard } from '../../components/cards/OrderCard';
import { StatCard } from '../../components/cards/StatCard';
import { EmptyState } from '../../components/common/Feedback';
import { demoMenu } from '../../constants/mockData';
import { listMockRecords, createMockRecord } from '../../services/mockRepository';

const checkoutSchema = z.object({
  name: z.string().trim().min(2, 'Enter the name for this order.').max(100),
  phone: z.string().trim().min(7, 'Enter a contact number.').max(30),
  table: z.string().trim().min(1, 'Choose a dining option.'),
  note: z.string().max(300),
});

function useCustomerOrders(poll = false) {
  const { user } = useAuth();
  const [result, setResult] = useState({ orders: [], loading: true, error: '' });

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (user?.isDemo) {
        setResult({ orders: listMockRecords('orders'), loading: false, error: '' });
        return;
      }

      try {
        const { data } = await api.get('/orders');
        if (active) setResult({ orders: data.orders, loading: false, error: '' });
      } catch (error) {
        if (active) setResult({ orders: [], loading: false, error: getErrorMessage(error) });
      }
    };

    void load();
    const timer = poll && user && !user.isDemo ? window.setInterval(load, 8000) : undefined;
    return () => {
      active = false;
      if (timer) window.clearInterval(timer);
    };
  }, [poll, user?.id, user?.isDemo]);

  return result;
}

function displayOrder(order) {
  const date = order.createdAt ? new Date(order.createdAt) : null;
  return {
    ...order,
    id: order.orderNumber || order._id,
    guest: order.customer?.name || 'Your order',
    table: order.table?.label || 'Table order',
    placed: date && !Number.isNaN(date.getTime())
      ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Today',
    total: `${order.currency || 'USD'} ${Number(order.total || 0).toFixed(2)}`,
  };
}

export function CustomerOverviewPage() {
  const { user } = useAuth();
  const { orders } = useCustomerOrders();
  const favorites = listMockRecords('favorites');
  const chartData = [
    { label: 'Oct', value: 3 }, { label: 'Nov', value: 5 }, { label: 'Dec', value: 2 },
  ];
  return <section className="ui-customer-page">
    <div className="ui-page-heading"><div><span className="eyebrow">YOUR DINEFLOW TABLE</span><h1>Welcome, {user.name?.split(' ')[1] || 'friend'}.</h1><p>Your favorite dishes, visits, and order updates in one place.</p></div><Link className="ui-button ui-button-primary" to="/customer/menu">Find your next favorite <ArrowRight size={16} /></Link></div>
    <div className="ui-stat-grid"><StatCard label="Demo orders" value={orders.length} change="Your order history" icon={ShoppingBag} /><StatCard label="Saved favorites" value={favorites.length} change="Ready for next time" icon={Check} tone="warm" /><StatCard label="Rewards points" value="240" change="Demo preview only" icon={UserRound} tone="soft" /></div>
    <div className="ui-customer-overview-grid"><ChartCard title="Visits at a glance" description="Sample visits over the last three months." data={chartData} color="#A5BCD3" /><section className="ui-panel"><header className="ui-panel-heading"><div><h2>Recent orders</h2><p>Sample orders for this demo workspace.</p></div><Link className="ui-text-action" to="/customer/orders">View all <ArrowRight size={14} /></Link></header><div className="ui-order-list">{orders.slice(0, 3).map((order) => <OrderCard key={order.id} order={order} />)}</div></section></div>
  </section>;
}

export function CustomerCartPage() {
  const { items, subtotal, setQuantity, removeItem } = useCart();
  const tax = Math.round(subtotal * 0.08 * 100) / 100;
  return <section className="ui-customer-page">
    <div className="ui-page-heading"><div><span className="eyebrow">A GOOD THING IS GATHERING</span><h1>Your cart</h1><p>Adjust quantities or head to the demo checkout.</p></div><Link className="ui-text-action" to="/customer/menu">Keep browsing <ArrowRight size={15} /></Link></div>
    {items.length ? <div className="ui-cart-layout"><section className="ui-panel ui-cart-lines">{items.map((item) => <article className="ui-cart-line" key={item.key}>
      <img src={item.image} alt="" /><div className="ui-cart-item"><strong>{item.name}</strong><span>{item.customizations.length ? item.customizations.join(' · ') : 'Prepared fresh for you'}</span><small>${item.price.toFixed(2)} each</small></div>
      <div className="ui-cart-quantity"><button type="button" aria-label={`Decrease ${item.name}`} onClick={() => setQuantity(item.key, item.quantity - 1)}><Minus size={14} /></button><span>{item.quantity}</span><button type="button" aria-label={`Increase ${item.name}`} onClick={() => setQuantity(item.key, item.quantity + 1)}><Plus size={14} /></button></div>
      <strong>${(item.price * item.quantity).toFixed(2)}</strong><button className="ui-icon-button ui-danger-icon" aria-label={`Remove ${item.name}`} type="button" onClick={() => removeItem(item.key)}><Trash2 size={16} /></button>
    </article>)}</section><aside className="ui-panel ui-cart-summary"><span className="eyebrow">ORDER SUMMARY</span><h2>Estimated total</h2><div><span>Subtotal</span><strong>${subtotal.toFixed(2)}</strong></div><div><span>Estimated tax</span><strong>${tax.toFixed(2)}</strong></div><div className="ui-total-line"><span>Total</span><strong>${(subtotal + tax).toFixed(2)}</strong></div><p>Demo only. No payment is collected.</p><Link className="ui-button ui-button-primary ui-button-block" to="/customer/checkout">Continue to checkout <ArrowRight size={16} /></Link></aside></div>
      : <section className="ui-panel"><EmptyState title="Your cart is waiting" description="Browse the menu and add a dish to start a demo order." action={<Link className="ui-button ui-button-primary" to="/customer/menu">Browse menu</Link>} /></section>}
  </section>;
}

export function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const tax = Math.round(subtotal * 0.08 * 100) / 100;
  if (!items.length) return <section className="ui-customer-page"><div className="ui-page-heading"><div><span className="eyebrow">DEMO CHECKOUT</span><h1>Your cart is empty</h1><p>Add a dish before continuing.</p></div></div><Link className="ui-button ui-button-primary" to="/customer/menu">Browse menu <ArrowRight size={15} /></Link></section>;

  const submit = (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    const parsed = checkoutSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }
    setSaving(true);
    const orderId = `DEMO-${Date.now().toString().slice(-6)}`;
    const order = createMockRecord('orders', {
      id: orderId,
      guest: parsed.data.name,
      table: parsed.data.table,
      placed: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      items: items.reduce((count, item) => count + item.quantity, 0),
      total: `$${(subtotal + tax).toFixed(2)}`,
      status: 'received (demo)',
    });
    clearCart();
    setSaving(false);
    notify('Demo order created locally. No payment was made.');
    navigate(`/customer/order-confirmation?id=${encodeURIComponent(order.id)}`, { state: { order } });
  };
  return <section className="ui-customer-page">
    <div className="ui-page-heading"><div><span className="eyebrow">DEMO CHECKOUT</span><h1>Confirm your order</h1><p>This prototype does not connect to a payment provider.</p></div></div>
    <div className="ui-checkout-grid"><form className="ui-panel ui-checkout-form" onSubmit={submit} noValidate>
      <h2>Dining details</h2><Input name="name" label="Name for the order" defaultValue={user.name} error={errors.name} autoComplete="name" /><Input name="phone" label="Contact number" type="tel" error={errors.phone} autoComplete="tel" />
      <Select name="table" label="Dining option" error={errors.table}><option value="">Choose one</option><option value="Table request">Dine in · request a table</option><option value="Takeaway">Takeaway</option></Select>
      <Textarea name="note" label="Note for the restaurant" rows="3" placeholder="Optional" error={errors.note} />
      <div className="ui-demo-payment-note"><strong>Payment is not enabled</strong><span>This step creates a local sample order only. No card details are requested and no payment is processed.</span></div>
      <Button type="submit" loading={saving}>Place demo order <ArrowRight size={16} /></Button>
    </form><aside className="ui-panel ui-cart-summary"><span className="eyebrow">YOUR ITEMS</span><h2>{items.length} {items.length === 1 ? 'dish' : 'dishes'}</h2>{items.map((item) => <div key={item.key}><span>{item.quantity} × {item.name}</span><strong>${(item.price * item.quantity).toFixed(2)}</strong></div>)}<div><span>Estimated tax</span><strong>${tax.toFixed(2)}</strong></div><div className="ui-total-line"><span>Total</span><strong>${(subtotal + tax).toFixed(2)}</strong></div></aside></div>
  </section>;
}

export function OrderConfirmationPage() {
  const location = useLocation();
  const [params] = useSearchParams();
  const orders = listMockRecords('orders');
  const order = location.state?.order || orders.find((record) => record.id === params.get('id'));
  if (!order) return <section className="ui-customer-page"><EmptyState title="No demo order found" description="Place a sample order to see its confirmation." action={<Link className="ui-button ui-button-primary" to="/customer/menu">Browse menu</Link>} /></section>;
  return <section className="ui-customer-page"><article className="ui-order-success">
    <span><Check size={26} /></span><span className="eyebrow">DEMO ORDER CREATED</span><h1>Thanks for joining us.</h1><p>Your local sample order <strong>{order.id}</strong> is ready to preview.</p><div className="ui-order-success-total"><span>Estimated total · {order.items} items</span><strong>{order.total}</strong></div><div className="ui-demo-payment-note"><strong>No payment was processed</strong><span>This is a frontend-only demonstration.</span></div><Link className="ui-button ui-button-primary" to={`/customer/tracking?id=${encodeURIComponent(order.id)}`}>Track sample order <ArrowRight size={16} /></Link>
  </article></section>;
}

export function CustomerTrackingPage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { orders, loading, error } = useCustomerOrders(true);
  const orderId = params.get('id');
  const order = useMemo(() => {
    const found = orders.find((entry) => entry.id === orderId || entry._id === orderId)
      || (!orderId ? orders[0] : null);
    return found && !user?.isDemo ? displayOrder(found) : found;
  }, [orderId, orders, user?.isDemo]);
  const steps = ['pending', 'preparing', 'ready', 'served'];
  const completedStatuses = ['approved', 'confirmed'];
  const currentStep = order
    ? Math.max(0, steps.indexOf(order.status), completedStatuses.includes(order.status) ? 0 : -1)
    : 0;

  if (loading) return <section className="ui-customer-page"><p role="status">Loading your order status…</p></section>;
  if (error) return <section className="ui-customer-page"><EmptyState title="Order status unavailable" description={error} action={<Link to="/customer/orders">View order history</Link>} /></section>;
  if (!order) return <section className="ui-customer-page"><EmptyState
    title={user?.isDemo ? 'No sample order found' : 'No live order found'}
    description={user?.isDemo
      ? 'Place a sample checkout order to preview its progress.'
      : orderId?.startsWith('DEMO-')
        ? 'This is a sample order ID and is not stored by the backend. Live orders are created by ordering from an active table QR code.'
        : 'This account has no matching order. Orders placed through a table QR session are tracked on the ordering page for that session.'}
    action={<Link to="/customer/orders">View order history</Link>}
  /></section>;

  const isDemo = Boolean(user?.isDemo);
  const statusLabel = order.status.replaceAll('_', ' ');
  const terminalStatus = ['cancelled', 'rejected', 'completed', 'refund_pending', 'refunded'].includes(order.status);
  return <section className="ui-customer-page"><div className="ui-page-heading"><div><span className="eyebrow">ORDER PROGRESS</span><h1>Tracking {order.id}</h1><p>{isDemo ? 'Sample progress only; this order is not sent to the restaurant.' : 'Live status from your restaurant order.'}</p></div><span className={`ui-status ${isDemo ? 'ui-status-demo' : `ui-status-${order.status}`}`}>{isDemo ? 'DEMO' : statusLabel}</span></div>
    <div className="ui-panel ui-tracking-panel"><div className="ui-tracking-summary"><span><Clock3 size={17} /> Placed {order.placed || 'today'}</span><strong>{order.total}</strong></div>
      {terminalStatus
        ? <p role="status">This order is {statusLabel}.</p>
        : <ol className="ui-tracking-steps">{steps.map((step, index) => <li className={index <= currentStep ? 'complete' : ''} key={step}><span>{index < currentStep ? <Check size={14} /> : index + 1}</span><strong>{step}</strong></li>)}</ol>}
      <p>{isDemo ? 'Sample order data is stored in memory during this browser session.' : 'Order status refreshes automatically every few seconds.'}</p></div>
  </section>;
}

export function CustomerProfilePage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [saved, setSaved] = useState(false);
  const save = (event) => {
    event.preventDefault();
    setSaved(true);
    notify('Profile preview saved for this page session only.');
  };
  return <section className="ui-customer-page"><div className="ui-page-heading"><div><span className="eyebrow">YOUR DETAILS</span><h1>My profile</h1><p>Review your contact information. Changes in this demo are not sent to an account service.</p></div></div>
    <form className="ui-panel ui-profile-form" onSubmit={save}><span className="ui-profile-avatar"><UserRound size={25} /></span><Input name="name" label="Full name" defaultValue={user.name} autoComplete="name" required /><Input name="email" label="Email address" type="email" defaultValue={user.email} autoComplete="email" required /><Input name="phone" label="Mobile number" type="tel" placeholder="Add a contact number" autoComplete="tel" /><Button type="submit">Save profile preview</Button>{saved && <p className="ui-success" role="status">Saved in this page session.</p>}</form>
  </section>;
}

export function CustomerOrderHistoryPage() {
  const { user } = useAuth();
  const { orders, loading, error } = useCustomerOrders();
  const navigate = useNavigate();
  const visibleOrders = user?.isDemo ? orders : orders.map(displayOrder);
  return <section className="ui-customer-page"><div className="ui-page-heading"><div><span className="eyebrow">YOUR VISITS</span><h1>Order history</h1><p>{user?.isDemo ? 'Sample orders in this demo session.' : 'Orders placed from your active table sessions.'}</p></div></div>
    {loading ? <p role="status">Loading your order history…</p>
      : error ? <EmptyState title="Order history unavailable" description={error} />
        : visibleOrders.length ? <div className="ui-order-grid">{visibleOrders.map((order) => <OrderCard order={order} key={order.id} onOpen={() => navigate(`/customer/tracking?id=${encodeURIComponent(order._id || order.id)}`)} />)}</div>
          : <EmptyState title="No orders yet" description={user?.isDemo ? 'Your sample orders will appear here.' : 'This account has no linked orders. Table QR orders are tracked on the ordering page for that table session.'} action={<Link to={user?.isDemo ? '/customer/menu' : '/menu'}>Browse menu</Link>} />}
  </section>;
}

export function RewardsPage() {
  const visits = listMockRecords('orders').length;
  return <section className="ui-customer-page"><div className="ui-page-heading"><div><span className="eyebrow">A LITTLE THANK-YOU</span><h1>Rewards & loyalty</h1><p>A visual preview of how a loyalty experience could feel.</p></div></div>
    <div className="ui-rewards-card"><span className="eyebrow">DINEFLOW TABLE CLUB · DEMO</span><strong>{240 + visits * 10} <small>points</small></strong><p>Sample points are illustrative and cannot be redeemed.</p><div className="ui-reward-progress"><span style={{ width: `${Math.min(88, 30 + visits * 8)}%` }} /></div><small>Demo reward progress · no value or redemption</small></div>
  </section>;
}

