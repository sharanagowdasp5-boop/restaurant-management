import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, ChefHat, Clock3, QrCode, RefreshCw, Utensils } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useToast } from '../components/Toast';
import { ConfirmationDialog } from '../components/modals/ConfirmationDialog';
import { Modal } from '../components/modals/Modal';
import { Button } from '../components/common/Button';
import { Input } from '../components/forms/Controls';
import { useAuth } from '../context/AuthContext';
import { api, getErrorMessage } from '../lib/api';

const stationLabels = {
  main_kitchen: 'Main Kitchen',
  indian_kitchen: 'Indian Kitchen',
  chinese_kitchen: 'Chinese Kitchen',
  bakery: 'Bakery',
  beverages: 'Beverages',
  dessert: 'Dessert',
};
const requestLabels = {
  call_waiter: 'Call waiter',
  drinking_water: 'Drinking water',
  extra_plates: 'Extra plates',
  extra_cutlery: 'Extra cutlery',
  tissue: 'Tissue',
  request_menu: 'Request menu',
  assistance: 'Assistance',
  request_manager: 'Request manager',
  food_complaint: 'Food complaint',
  bill_request: 'Bill request',
};

function usePolling(load, delay = 7000) {
  useEffect(() => {
    load();
    const timer = window.setInterval(load, delay);
    return () => window.clearInterval(timer);
  }, [delay, load]);
}

export function WaiterDashboard() {
  const [orders, setOrders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [tables, setTables] = useState([]);
  const [sessionQr, setSessionQr] = useState({});
  const [error, setError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const [discountOrder, setDiscountOrder] = useState(null);
  const [discountValue, setDiscountValue] = useState('0');
  const [confirmation, setConfirmation] = useState(null);
  const { notify } = useToast();
  const { user } = useAuth();
  const load = useCallback(async () => {
    try {
      const [orderResponse, requestResponse, tableResponse] = await Promise.all([api.get('/orders'), api.get('/dining/requests'), api.get('/tables')]);
      setOrders(orderResponse.data.orders);
      setRequests(requestResponse.data.requests);
      setTables(tableResponse.data.tables);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, []);
  usePolling(load);

  const updateOrder = async (id, status) => {
    setBusyAction(id);
    try {
      await api.patch(`/orders/${id}/status`, { status });
      notify(`Order updated: ${status.replace('_', ' ')}.`);
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    } finally {
      setBusyAction('');
    }
  };
  const updateRequest = async (id, status) => {
    setBusyAction(id);
    try {
      await api.patch(`/dining/requests/${id}`, { status });
      notify('Customer request updated.');
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    } finally {
      setBusyAction('');
    }
  };
  const applyDiscount = async (event) => {
    event.preventDefault();
    const amount = Number(discountValue);
    if (!Number.isFinite(amount) || amount < 0) {
      notify('Enter a valid discount amount.', 'error');
      return;
    }
    try {
      await api.patch(`/orders/${discountOrder._id}/discount`, { amount });
      setDiscountOrder(null);
      notify('Order discount applied.');
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };
  const requestSettlement = (table) => setConfirmation({
    title: `Settle table ${table.label}?`,
    description: 'This will close the active table session and move the table to cleaning.',
    confirmLabel: 'Settle table',
    action: () => settleTable(table),
  });
  const createSession = async (table) => {
    try {
      const { data } = await api.post(`/tables/${table._id}/session`, { expiresInMinutes: 360 });
      setSessionQr((current) => ({ ...current, [table._id]: { url: data.orderingUrl, expiresAt: data.session.expiresAt } }));
      notify(`Ordering QR ready for table ${table.label}.`);
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };
  const startSession = (table) => {
    if (table.activeSession) {
      setConfirmation({
        title: 'Rotate this table QR?',
        description: 'The current ordering code will stop working when the new code is created.',
        confirmLabel: 'Rotate QR',
        action: () => createSession(table),
      });
      return;
    }
    return createSession(table);
  };
  const settleTable = async (table) => {
    try {
      await api.post(`/tables/${table._id}/settle`);
      setSessionQr((current) => {
        const next = { ...current };
        delete next[table._id];
        return next;
      });
      notify(`Table ${table.label} moved to cleaning.`);
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };
  const confirmClean = async (table) => {
    try {
      await api.post(`/tables/${table._id}/clean`);
      notify(`Table ${table.label} is available.`);
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };

  const openOrders = orders.filter((order) => !['completed', 'cancelled', 'rejected', 'refunded'].includes(order.status));
  const openRequests = requests.filter((request) => request.status !== 'completed');
  return <section className="operations-page">
    <div className="page-heading"><div><span className="eyebrow">LIVE FLOOR SERVICE</span><h1>Waiter dashboard</h1><p>Orders, customer requests and table service in one live view.</p></div><span className="heading-stamp"><span className="online-dot" /> LIVE UPDATES</span></div>
    {error && <div className="form-error" role="alert">{error}<button type="button" className="text-button" onClick={load}>Retry</button></div>}
    <div className="operations-summary"><div><span>Open orders</span><strong>{openOrders.length}</strong></div><div><span>Open requests</span><strong>{openRequests.length}</strong></div><div><span>Escalated</span><strong>{requests.filter((request) => request.status === 'escalated').length}</strong></div></div>
    <section className="panel assigned-tables-panel"><div className="directory-heading"><div><h2>Assigned tables</h2><p>Table access is limited to your assignments for waiter accounts.</p></div><span className="count-pill">{tables.length} TABLES</span></div>
      {tables.length ? <div className="assigned-table-grid">{tables.map((table) => <article className="assigned-table-card" key={table._id}>
        <div className="operation-card-head"><strong>{table.label}</strong><span className={`status-pill status-${table.status}`}>{table.status.replace('_', ' ')}</span></div>
        <span className="assigned-table-meta">{table.capacity} seats · {table.location || 'Dining room'}</span>
        <div className="operation-actions">
          {table.status === 'cleaning' ? user.role === 'cashier' ? <span className="assigned-table-meta">Waiting for cleaning confirmation</span> : <button className="button button-dark button-small" onClick={() => confirmClean(table)}><Check size={14} /> Confirm clean</button>
            : user.role === 'cashier' ? table.activeSession ? <button className="button button-dark button-small" onClick={() => requestSettlement(table)}>Settle</button> : <span className="assigned-table-meta">No active session</span>
              : <button className="button button-light button-small" onClick={() => startSession(table)}><QrCode size={14} /> {table.activeSession ? 'Rotate QR' : 'Start session'}</button>}
        </div>
        {sessionQr[table._id] && <div className="assigned-table-qr"><QRCodeSVG value={sessionQr[table._id].url} size={150} level="M" includeMargin /><span>Show guests at this table · expires {new Date(sessionQr[table._id].expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>}
      </article>)}</div> : <div className="operations-empty"><Utensils size={22} /><strong>No assigned tables</strong><span>A manager can assign tables to your waiter account.</span></div>}
    </section>
    <div className="operations-columns">
      <section className="panel operations-panel"><div className="directory-heading"><div><h2><Utensils size={17} /> Orders</h2><p>New guest orders require approval before kitchen preparation.</p></div><button className="icon-button" aria-label="Refresh orders" onClick={load}><RefreshCw size={15} /></button></div>
        {openOrders.length ? <div className="operations-list">{openOrders.map((order) => <article className="operation-card" key={order._id}>
          <div className="operation-card-head"><span className="eyebrow">{order.orderNumber}</span><span className={`status-pill status-${order.status}`}>{order.status.replace('_', ' ')}</span></div>
          <h3>{order.table?.label ? `Table ${order.table.label}` : 'Counter order'}</h3>
          <div className="operation-order-lines">{order.items.map((item, index) => <div key={`${item.name}-${index}`}><strong>{item.quantity} × {item.name}</strong>{item.customizations?.length > 0 && <span>{item.customizations.join(' · ')}</span>}{item.allergens?.length > 0 && <small className="kitchen-allergen-warning">Allergy warning: {item.allergens.join(', ')}</small>}{item.specialInstructions && <small>Note: {item.specialInstructions}</small>}</div>)}</div>
          {order.specialInstructions && <p className="operation-note">Order note: {order.specialInstructions}</p>}
          <div className="operation-card-foot"><strong>{order.currency || 'USD'} {Number(order.total).toFixed(2)}{order.discountAmount > 0 && <small className="discount-caption"> · includes {order.currency || 'USD'} {Number(order.discountAmount).toFixed(2)} discount</small>}</strong><div className="operation-actions">
            {['administrator', 'owner', 'manager', 'cashier'].includes(user.role) && <button type="button" className="text-button" disabled={busyAction === order._id} onClick={() => { setDiscountValue('0'); setDiscountOrder(order); }}>Discount</button>}
            {['administrator', 'owner', 'manager', 'waiter'].includes(user.role) && order.status === 'pending' && <><button type="button" className="button button-dark button-small" disabled={busyAction === order._id} onClick={() => updateOrder(order._id, 'approved')}><Check size={14} /> Approve</button><button type="button" className="text-button text-danger" disabled={busyAction === order._id} onClick={() => updateOrder(order._id, 'rejected')}>Reject</button></>}
            {['administrator', 'owner', 'manager', 'waiter'].includes(user.role) && order.status === 'approved' && <button type="button" className="button button-dark button-small" disabled={busyAction === order._id} onClick={() => updateOrder(order._id, 'preparing')}>Send to kitchen</button>}
            {order.status === 'ready' && <button type="button" className="button button-dark button-small" disabled={busyAction === order._id} onClick={() => updateOrder(order._id, 'served')}>Mark served</button>}
            {order.status === 'served' && <button type="button" className="button button-dark button-small" disabled={busyAction === order._id} onClick={() => updateOrder(order._id, 'completed')}>Complete</button>}
          </div></div>
        </article>)}</div> : <div className="operations-empty"><Utensils size={22} /><strong>No active orders</strong><span>New approved table orders will appear here.</span></div>}
      </section>
      <section className="panel operations-panel"><div className="directory-heading"><div><h2><Bell size={17} /> Customer requests</h2><p>Unanswered requests are escalated after two minutes.</p></div><span className="count-pill">{openRequests.length} OPEN</span></div>
        {openRequests.length ? <div className="operations-list">{openRequests.map((request) => <article className={`operation-request${request.status === 'escalated' ? ' request-escalated' : ''}`} key={request._id}>
          <div><strong>{requestLabels[request.type] || request.type}</strong><span>Table {request.table?.label || '—'}</span>{request.details && <small>{request.details}</small>}</div><span className={`status-pill status-${request.status}`}>{request.status.replace('_', ' ')}</span>
          <div className="operation-actions">{request.status === 'pending' || request.status === 'escalated' ? <button className="button button-dark button-small" disabled={busyAction === request._id} onClick={() => updateRequest(request._id, 'accepted')}>Accept</button> : request.status === 'accepted' ? <button className="button button-light button-small" disabled={busyAction === request._id} onClick={() => updateRequest(request._id, 'in_progress')}>Start</button> : <button className="button button-light button-small" disabled={busyAction === request._id} onClick={() => updateRequest(request._id, 'completed')}>Complete</button>}</div>
        </article>)}</div> : <div className="operations-empty"><Check size={22} /><strong>All caught up</strong><span>New guest requests will appear here.</span></div>}
      </section>
    </div>
    <Modal open={Boolean(discountOrder)} onClose={() => setDiscountOrder(null)} title="Apply an order discount" description={discountOrder ? `Subtotal ${discountOrder.currency || 'USD'} ${Number(discountOrder.subtotal).toFixed(2)}. The server remains the source of truth.` : undefined} footer={<><Button type="button" variant="subtle" onClick={() => setDiscountOrder(null)}>Cancel</Button><Button type="submit" form="discount-form">Apply discount</Button></>}>
      <form id="discount-form" onSubmit={applyDiscount}>
        <Input label={`Discount amount (${discountOrder?.currency || 'USD'})`} name="discountAmount" type="number" min="0" step="0.01" value={discountValue} onChange={(event) => setDiscountValue(event.target.value)} required />
      </form>
    </Modal>
    <ConfirmationDialog open={Boolean(confirmation)} title={confirmation?.title} description={confirmation?.description} confirmLabel={confirmation?.confirmLabel} onCancel={() => setConfirmation(null)} onConfirm={async () => {
      const action = confirmation?.action;
      setConfirmation(null);
      await action?.();
    }} />
  </section>;
}

export function KitchenDashboard() {
  const [station, setStation] = useState('main_kitchen');
  const [stations, setStations] = useState(Object.keys(stationLabels));
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [busyAction, setBusyAction] = useState('');
  const { notify } = useToast();
  const load = useCallback(async () => {
    try {
      const [{ data }, stationResponse] = await Promise.all([
        api.get('/orders/kitchen', { params: { station } }),
        api.get('/dining/stations'),
      ]);
      setOrders(data.orders);
      setStations(stationResponse.data.stations);
      setError('');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, [station]);
  usePolling(load);

  const progress = async (order, item, status) => {
    const key = `${order._id}:${item._id}`;
    setBusyAction(key);
    try {
      await api.patch(`/orders/${order._id}/items/${item._id}/preparation`, { status, station });
      notify(`${item.name}: ${status}.`);
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    } finally {
      setBusyAction('');
    }
  };
  const nextStatus = { new: 'accepted', accepted: 'preparing', preparing: 'ready' };
  const statusLabel = { new: 'Accept', accepted: 'Start preparing', preparing: 'Mark ready' };
  return <section className="operations-page kitchen-page">
    <div className="page-heading"><div><span className="eyebrow">KITCHEN DISPLAY SYSTEM</span><h1>Kitchen tickets</h1><p>Orders appear here only after waiter approval and are routed by menu station.</p></div><span className="heading-stamp"><ChefHat size={17} /> LIVE KDS</span></div>
    <div className="kitchen-toolbar"><label className="form-field"><span>Kitchen station</span><select value={station} onChange={(event) => setStation(event.target.value)}>{stations.map((entry) => <option value={entry} key={entry}>{stationLabels[entry] || entry}</option>)}</select></label><span className="kitchen-refresh"><Clock3 size={15} /> Refreshes every 7 seconds</span></div>
    {error && <div className="form-error" role="alert">{error}<button type="button" className="text-button" onClick={load}>Retry</button></div>}
    {orders.length ? <div className="kitchen-order-grid">{orders.map((order) => <article className="kitchen-ticket" key={order._id}>
      <header><span><strong>{order.orderNumber}</strong><small>{order.table?.label ? `Table ${order.table.label}` : 'Table session'}</small></span><span className={`status-pill status-${order.status}`}>{order.status.replace('_', ' ')}</span></header>
      <div className={`kitchen-ticket-time${Date.now() - new Date(order.createdAt).getTime() > 20 * 60_000 ? ' kitchen-delayed' : ''}`}>Received {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {Math.max(0, Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60_000))} min elapsed{Date.now() - new Date(order.createdAt).getTime() > 20 * 60_000 ? ' · DELAYED' : ''}</div>
      {order.stationItems.map((item) => <section className="kitchen-ticket-item" key={item._id}>
        <div className="kitchen-item-name"><strong>{item.quantity} × {item.name}</strong><span className={`status-pill status-${item.preparationStatus}`}>{item.preparationStatus}</span></div>
        {item.customizations?.length > 0 && <p>{item.customizations.join(' · ')}</p>}
        {item.allergens?.length > 0 && <p className="kitchen-allergen-warning">Allergy warning: {item.allergens.join(', ')}</p>}
        {item.specialInstructions && <p className="kitchen-special-note">Note: {item.specialInstructions}</p>}
        <button type="button" className="button button-dark button-small" disabled={!nextStatus[item.preparationStatus] || busyAction === `${order._id}:${item._id}`} onClick={() => progress(order, item, nextStatus[item.preparationStatus])}>{statusLabel[item.preparationStatus] || 'Ready'}</button>
      </section>)}
      {order.specialInstructions && <p className="kitchen-special-note">Order note: {order.specialInstructions}</p>}
    </article>)}</div> : <div className="panel operations-empty"><ChefHat size={24} /><strong>Nothing cooking at {stationLabels[station]}</strong><span>Approved orders for this station will arrive here automatically.</span></div>}
  </section>;
}
