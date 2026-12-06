import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Clock3, Leaf, Minus, Plus, UtensilsCrossed } from 'lucide-react';
import { Brand } from '../components/Shell';
import { useToast } from '../components/Toast';
import { api, getErrorMessage } from '../lib/api';

const money = (amount, currency) => `${currency || 'USD'} ${Number(amount || 0).toFixed(2)}`;
const requestButtons = [
  ['call_waiter', 'Call waiter'],
  ['drinking_water', 'Drinking water'],
  ['extra_plates', 'Extra plates'],
  ['extra_cutlery', 'Extra cutlery'],
  ['tissue', 'Tissue'],
  ['request_menu', 'Request menu'],
  ['assistance', 'Assistance'],
  ['request_manager', 'Request manager'],
  ['food_complaint', 'Food complaint'],
  ['bill_request', 'Request bill'],
];

function ItemImage({ item }) {
  const [failed, setFailed] = useState(false);
  return item.imageUrl && !failed
    ? <img src={item.imageUrl} alt={item.name} loading="lazy" onError={() => setFailed(true)} />
    : <div className="order-image-placeholder"><UtensilsCrossed size={26} /><span>Fresh from our kitchen</span></div>;
}

function newIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function OrderPage() {
  const { notify } = useToast();
  const [sessionToken] = useState(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get('session');
    if (token) window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    return token || '';
  });
  const [dining, setDining] = useState(null);
  const [loading, setLoading] = useState(Boolean(sessionToken));
  const [error, setError] = useState('');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [customizations, setCustomizations] = useState({});
  const [cart, setCart] = useState([]);
  const [placing, setPlacing] = useState(false);
  const [order, setOrder] = useState(null);
  const [orderInstructions, setOrderInstructions] = useState('');
  const [requests, setRequests] = useState({});
  const idempotencyKey = useRef(newIdempotencyKey());

  const sessionHeaders = useMemo(() => ({ 'X-Table-Session': sessionToken }), [sessionToken]);
  const currency = dining?.restaurant?.currency || 'USD';
  const taxRate = dining?.restaurant?.taxRate || 0;
  const visibleItems = useMemo(() => (dining?.items || []).filter((item) => (
    (!category || String(item.category?._id) === category)
    && (!search.trim() || `${item.name} ${item.description || ''}`.toLowerCase().includes(search.trim().toLowerCase()))
  )), [category, dining, search]);
  const subtotal = cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const tax = Math.round(subtotal * taxRate * 100) / 100;

  useEffect(() => {
    if (!sessionToken) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    api.get('/dining/menu', { headers: sessionHeaders })
      .then(({ data }) => { if (active) setDining(data); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [sessionHeaders, sessionToken]);

  useEffect(() => {
    if (!order?._id || !sessionToken) return undefined;
    let active = true;
    const refresh = () => api.get(`/dining/orders/${order._id}`, { headers: sessionHeaders })
      .then(({ data }) => { if (active) setOrder(data.order); })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      });
    const timer = window.setInterval(refresh, 8000);
    return () => { active = false; window.clearInterval(timer); };
  }, [order?._id, sessionHeaders, sessionToken]);

  const changeCustomization = (itemId, patch) => {
    setCustomizations((current) => ({ ...current, [itemId]: { ...current[itemId], ...patch } }));
  };

  const addItem = (item) => {
    const choice = customizations[item._id] || {};
    const variant = item.variants?.find((entry) => entry.name === choice.variant);
    const addOns = (choice.addOns || []).map((name) => item.addOns.find((entry) => entry.name === name)).filter(Boolean);
    const unitPrice = item.price + (variant?.priceDelta || 0) + addOns.reduce((sum, entry) => sum + entry.price, 0);
    const specialInstructions = choice.specialInstructions || '';
    const key = `${item._id}|${variant?.name || ''}|${addOns.map((entry) => entry.name).sort().join(',')}|${specialInstructions}`;
    setCart((current) => {
      const match = current.find((line) => line.key === key);
      if (match) return current.map((line) => line.key === key ? { ...line, quantity: line.quantity + 1 } : line);
      return [...current, {
        key,
        menuItem: item._id,
        name: item.name,
        quantity: 1,
        price: unitPrice,
        unitPrice,
        variant: variant?.name || '',
        addOns: addOns.map((entry) => entry.name),
        specialInstructions,
      }];
    });
    notify(`${item.name} added to your order.`);
  };

  const changeQuantity = (key, delta) => {
    setCart((current) => current.map((line) => line.key === key
      ? { ...line, quantity: line.quantity + delta }
      : line).filter((line) => line.quantity > 0));
  };

  const placeOrder = async () => {
    if (!cart.length || placing) return;
    setPlacing(true);
    try {
      const { data } = await api.post('/dining/orders', {
        specialInstructions: orderInstructions.trim(),
        items: cart.map(({ menuItem, quantity, variant, addOns, specialInstructions }) => ({
          menuItem,
          quantity,
          ...(variant ? { variant } : {}),
          addOns,
          ...(specialInstructions ? { specialInstructions } : {}),
        })),
      }, { headers: { ...sessionHeaders, 'Idempotency-Key': idempotencyKey.current } });
      setOrder(data.order);
      setCart([]);
      setOrderInstructions('');
      idempotencyKey.current = newIdempotencyKey();
      notify('Your order has been sent to the team.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setPlacing(false);
    }
  };

  const sendRequest = async (type) => {
    if (requests[type]) return;
    setRequests((current) => ({ ...current, [type]: true }));
    try {
      await api.post('/dining/requests', { type }, { headers: sessionHeaders });
      notify('Your request has been sent.');
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    } finally {
      setRequests((current) => ({ ...current, [type]: false }));
    }
  };

  if (!sessionToken) return <main className="order-page">
    <header className="menu-nav"><Brand /><Link to="/menu">Browse public menu</Link></header>
    <section className="order-gate">
      <span className="feature-icon feature-icon-warm"><UtensilsCrossed size={23} /></span>
      <span className="eyebrow">SECURE TABLE ORDERING</span>
      <h1>Ask your server to activate this table.</h1>
      <p>Ordering is available only through an active, staff-approved dining session. A table number or permanent QR alone never grants access.</p>
      <Link to="/menu" className="button button-dark">Explore the public menu</Link>
    </section>
  </main>;

  if (loading) return <main className="order-page"><div className="order-loading"><span className="spinner" />Verifying your table session…</div></main>;
  if (error && !dining) return <main className="order-page"><div className="order-gate"><span className="eyebrow">SESSION UNAVAILABLE</span><h1>This table session can’t be used.</h1><p>{error}</p><p>Please ask a team member to start a new dining session and show you its active QR code.</p></div></main>;

  const orderStatus = order?.status === 'approved' ? 'approved and sent to the kitchen' : order?.status;
  return <main className="order-page">
    <header className="order-header">
      <Brand compact />
      <div className="order-table-label"><span className="online-dot" /><span>TABLE {dining?.table?.label}</span></div>
      <span className="order-restaurant-name">{dining?.restaurant?.name || 'Restaurant menu'}</span>
    </header>
    <section className="order-hero"><span className="eyebrow">MADE FOR THIS TABLE</span><h1>Good food, <em>your way.</em></h1><p>Choose your dishes and send your order directly to our team.</p></section>
    {error && <div className="order-inline-error" role="alert">{error}</div>}
    {order && <section className="order-confirmation" aria-live="polite">
      <span className="feature-icon"><Check size={19} /></span>
      <div><span className="eyebrow">ORDER {order.orderNumber}</span><h2>Your order is {orderStatus}.</h2><p>Total {money(order.total, order.currency)} · We’ll keep this page updated as your meal is prepared.</p></div>
      <span className={`status-pill status-${order.status}`}>{order.status.replace('_', ' ')}</span>
      <div className="order-confirmation-items">{order.items.map((item, index) => <span key={`${item.name}-${index}`}>{item.quantity} × {item.name}{item.customizations?.length ? ` · ${item.customizations.join(', ')}` : ''}</span>)}</div>
    </section>}
    <div className="order-layout">
      <section className="order-menu-section">
        <div className="order-menu-tools"><label className="menu-search"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search our menu" aria-label="Search dishes" /></label></div>
        <nav className="menu-category-list" aria-label="Menu categories">
          <button type="button" className={`category-chip${!category ? ' selected' : ''}`} onClick={() => setCategory('')}>All dishes</button>
          {dining?.categories?.map((entry) => <button type="button" className={`category-chip${category === entry._id ? ' selected' : ''}`} key={entry._id} onClick={() => setCategory(entry._id)}>{entry.name}</button>)}
        </nav>
        {visibleItems.length ? <div className="order-menu-grid">{visibleItems.map((item) => {
          const choice = customizations[item._id] || {};
          return <article className="order-food-card" key={item._id}>
            <div className="order-food-image"><ItemImage item={item} /><span>{item.category?.name || 'Menu'}</span></div>
            <div className="order-food-copy">
              <div className="menu-card-title"><h2>{item.name}</h2><strong>{money(item.price, currency)}</strong></div>
              <p>{item.description || 'Freshly prepared by our kitchen.'}</p>
              <div className="order-food-meta"><span><Clock3 size={13} /> {item.preparationMinutes} min</span><span className={`diet-badge diet-${item.dietaryType}`}><Leaf size={12} /> {item.dietaryType?.replace('_', ' ')}</span><span>Spice {item.spiceLevel}/5</span></div>
              {item.portionSize && <p className="order-portion">{item.portionSize}</p>}
              {item.ingredients?.length > 0 && <p className="order-food-details"><strong>Ingredients</strong> {item.ingredients.join(', ')}</p>}
              {item.allergens?.length > 0 && <p className="order-food-details order-allergens"><strong>Allergens</strong> {item.allergens.join(', ')}</p>}
              {item.variants?.length > 0 && <label className="order-choice"><span>Choose portion</span><select value={choice.variant || ''} onChange={(event) => changeCustomization(item._id, { variant: event.target.value })}><option value="">Standard</option>{item.variants.map((variant) => <option value={variant.name} key={variant.name}>{variant.name}{variant.priceDelta ? ` (+${money(variant.priceDelta, currency)})` : ''}</option>)}</select></label>}
              {item.addOns?.length > 0 && <fieldset className="order-addons"><legend>Add-ons</legend>{item.addOns.map((addOn) => <label key={addOn.name}><input type="checkbox" checked={(choice.addOns || []).includes(addOn.name)} onChange={(event) => changeCustomization(item._id, { addOns: event.target.checked ? [...(choice.addOns || []), addOn.name] : (choice.addOns || []).filter((name) => name !== addOn.name) })} /><span>{addOn.name} <small>+{money(addOn.price, currency)}</small></span></label>)}</fieldset>}
              <label className="order-choice"><span>Special instruction</span><input maxLength="300" value={choice.specialInstructions || ''} onChange={(event) => changeCustomization(item._id, { specialInstructions: event.target.value })} placeholder="Optional" /></label>
              <button type="button" className="button button-dark order-add-button" onClick={() => addItem(item)}><Plus size={16} /> Add to order</button>
            </div>
          </article>;
        })}</div> : <div className="order-empty-menu">No dishes match your search.</div>}
        <section className="order-help-panel"><div><span className="eyebrow">NEED A HAND?</span><h2>One tap brings our team to you.</h2><p>Requests are tied to this active table session.</p></div><div className="order-request-grid">{requestButtons.map(([type, label]) => <button key={type} type="button" onClick={() => sendRequest(type)} disabled={requests[type]}>{requests[type] ? 'Sent' : label}</button>)}</div></section>
      </section>
      <aside className="order-cart">
        <div className="order-cart-head"><div><span className="eyebrow">YOUR TABLE</span><h2>Your order</h2></div><span className="count-pill">{cart.reduce((sum, line) => sum + line.quantity, 0)} ITEMS</span></div>
        {cart.length ? <div className="order-cart-lines">{cart.map((line) => <article className="order-cart-line" key={line.key}>
          <div className="order-cart-line-copy"><strong>{line.name}</strong><span>{[line.variant, ...line.addOns].filter(Boolean).join(' · ') || 'Standard'}</span>{line.specialInstructions && <small>{line.specialInstructions}</small>}<strong>{money(line.unitPrice * line.quantity, currency)}</strong></div>
          <div className="order-quantity"><button type="button" aria-label={`Remove one ${line.name}`} onClick={() => changeQuantity(line.key, -1)}><Minus size={13} /></button><span>{line.quantity}</span><button type="button" aria-label={`Add one ${line.name}`} onClick={() => changeQuantity(line.key, 1)}><Plus size={13} /></button></div>
        </article>)}</div> : <div className="order-cart-empty"><UtensilsCrossed size={23} /><strong>Your order starts here</strong><span>Add a dish to begin.</span></div>}
        <label className="order-instructions"><span>Order note</span><textarea rows="2" maxLength="500" value={orderInstructions} onChange={(event) => setOrderInstructions(event.target.value)} placeholder="Anything else the team should know?" /></label>
        <div className="order-totals"><div><span>Subtotal</span><strong>{money(subtotal, currency)}</strong></div><div><span>Tax</span><strong>{money(tax, currency)}</strong></div><div className="order-total"><span>Total</span><strong>{money(subtotal + tax, currency)}</strong></div></div>
        <button type="button" className="button button-dark order-submit" onClick={placeOrder} disabled={!cart.length || placing}>{placing ? 'Sending order…' : 'Place order'} <Check size={16} /></button>
        <p className="order-secure-note">Prices and tax are validated by the restaurant server.</p>
      </aside>
    </div>
    <footer className="menu-footer"><Brand compact /><span>Good food, thoughtful flow.</span><span className="order-session-footer">Secure table session active</span></footer>
  </main>;
}
