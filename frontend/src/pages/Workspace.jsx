import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { ArrowRight, BadgeCheck, BookOpen, Building2, ChefHat, Check, CircleUserRound, Clock3, DoorOpen, LayoutDashboard, LogOut, Pencil, Plus, QrCode, Receipt, Settings2, ShieldCheck, Table2, Trash2, UserPlus, Users, Utensils, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { api, getErrorMessage } from '../lib/api';
import { getScreensForRole } from '../constants/workspaceModules';
import { mockData } from '../constants/mockData';
import { ChartCard } from '../components/cards/ChartCard';
import { OrderCard } from '../components/cards/OrderCard';
import { StatCard } from '../components/cards/StatCard';
import { ConfirmationDialog } from '../components/modals/ConfirmationDialog';

const staffRoles = ['manager', 'waiter', 'chef', 'cashier'];
const roleLabel = (role) => !role ? 'Unknown role' : role === 'administrator' ? 'System administrator' : role === 'owner' ? 'Restaurant owner' : role[0].toUpperCase() + role.slice(1);

export function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen"><span className="spinner" /><span>Checking your session…</span></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/unauthorized" replace />;
  return <Outlet />;
}

export function WorkspaceLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();
  const adminOrManager = ['administrator', 'owner', 'manager'].includes(user.role);
  const links = [
    { to: '/workspace', label: 'Overview', icon: LayoutDashboard, end: true },
    ...(adminOrManager ? [
      { to: '/workspace/staff', label: 'Staff', icon: Users },
      { to: '/workspace/menu', label: 'Menu', icon: BookOpen },
      { to: '/workspace/restaurant', label: 'Restaurant', icon: Building2 },
      { to: '/workspace/tables', label: 'Tables', icon: Table2 },
      { to: '/workspace/settings', label: 'Settings', icon: Settings2 },
    ] : []),
    ...(['administrator', 'owner', 'manager', 'waiter', 'cashier'].includes(user.role)
      ? [{ to: '/workspace/service', label: 'Service', icon: CircleUserRound }]
      : []),
    ...(['administrator', 'owner', 'manager', 'chef'].includes(user.role)
      ? [{ to: '/workspace/kitchen', label: 'Kitchen', icon: ChefHat }]
      : []),
    ...(user.role === 'administrator' ? [
      { to: '/workspace/owners', label: 'Owner applications', icon: Clock3 },
      { to: '/workspace/administrators', label: 'Admin accounts', icon: UserPlus },
    ] : []),
  ];

  const signOut = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };

  return <div className="workspace">
    <aside className="sidebar">
      <div className="sidebar-brand"><Link to="/"><span className="brand-mark"><Utensils size={18} /></span><span>Dine<span className="brand-light">Flow</span></span></Link><span className="sidebar-caption">RESTAURANT OPERATIONS</span></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="side-nav">{links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `side-link${isActive ? ' active' : ''}`}><Icon size={18} />{label}</NavLink>)}</nav>
      <div className="sidebar-bottom">
        <div className="account-card"><span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span><div className="account-text"><strong>{user.name}</strong><span>{roleLabel(user.role)}</span></div></div>
        <button type="button" className="side-link signout" onClick={signOut}><LogOut size={18} />Sign out</button>
      </div>
    </aside>
    <main className="workspace-main">
      <header className="workspace-topbar"><div><span className="topbar-kicker">DINEFLOW / WORKSPACE</span><strong>{roleLabel(user.role)}</strong></div><div className="topbar-status"><span className="online-dot" />Account active</div></header>
      <div className="workspace-content"><Outlet /></div>
    </main>
  </div>;
}

export function WorkspaceOverview() {
  const { user } = useAuth();
  const isManager = ['administrator', 'owner', 'manager'].includes(user.role);
  if (user.isDemo) {
    const orders = mockData.orders;
    const screens = getScreensForRole(user.role).slice(0, 4);
    return <section className="ui-demo-overview">
      <div className="ui-page-heading"><div><span className="eyebrow">YOUR RESTAURANT, IN FLOW · DEMO</span><h1>Good day, {user.name?.split(' ')[1] || 'team'}.</h1><p>Explore role-specific screens using local sample data. No backend records are changed.</p></div></div>
      <div className="ui-stat-grid"><StatCard label="Open orders" value={orders.filter((order) => !['served', 'completed'].includes(order.status)).length} change="Sample service queue" icon={Utensils} /><StatCard label="Reservations" value={mockData.reservations.length} change="Sample bookings" icon={Clock3} tone="warm" /><StatCard label="Team on shift" value={mockData.staff.length} change="Sample directory" icon={Users} tone="soft" /></div>
      <div className="ui-customer-overview-grid"><ChartCard title="Service activity" description="Sample order activity by day." data={[{ label: 'Mon', value: 12 }, { label: 'Tue', value: 18 }, { label: 'Wed', value: 16 }, { label: 'Thu', value: 24 }, { label: 'Fri', value: 31 }, { label: 'Sat', value: 38 }, { label: 'Sun', value: 27 }]} /><section className="ui-panel"><header className="ui-panel-heading"><div><h2>Recent orders</h2><p>Demo data only</p></div><Link className="ui-text-action" to="/workspace/service">Open service <ArrowRight size={14} /></Link></header><div className="ui-order-list">{orders.slice(0, 3).map((order) => <OrderCard key={order.id} order={order} />)}</div></section></div>
      <section className="ui-panel ui-demo-shortcuts"><header className="ui-panel-heading"><div><h2>Your role tools</h2><p>Open a working demo screen for your role.</p></div></header><div className="ui-shortcut-grid">{screens.map((screen) => <Link key={screen.key} to={`/workspace/${screen.path}`}><span>{screen.group}</span><strong>{screen.label}</strong><ArrowRight size={16} /></Link>)}</div></section>
    </section>;
  }
  return <section>
    <div className="page-heading"><div><span className="eyebrow">YOUR RESTAURANT, IN FLOW</span><h1>Good day, {user.name?.split(' ')[0]}.</h1><p>Your DineFlow foundation is ready. Here’s where you can get started.</p></div><span className="heading-stamp"><Utensils size={19} /> SINGLE RESTAURANT WORKSPACE</span></div>
    {isManager ? <div className="feature-grid">
      <Link to="/workspace/staff" className="feature-card"><span className="feature-icon"><Users size={20} /></span><span className="feature-step">01 / PEOPLE</span><h2>Staff management</h2><p>Create staff invitations, review access, and keep your team roles up to date.</p><span className="feature-action">Manage your team <span>↗</span></span></Link>
      <Link to="/workspace/restaurant" className="feature-card"><span className="feature-icon feature-icon-warm"><Building2 size={20} /></span><span className="feature-step">02 / PLACE</span><h2>Restaurant details</h2><p>Set the contact, location, currency, and tax information for your restaurant.</p><span className="feature-action">Edit restaurant <span>↗</span></span></Link>
      <Link to="/workspace/tables" className="feature-card"><span className="feature-icon feature-icon-soft"><Table2 size={20} /></span><span className="feature-step">03 / FLOOR</span><h2>Dining tables</h2><p>Set up your dining room tables and keep their availability current.</p><span className="feature-action">View tables <span>↗</span></span></Link>
      {user.role === 'administrator' && <><Link to="/workspace/owners" className="feature-card"><span className="feature-icon"><Clock3 size={20} /></span><span className="feature-step">04 / APPROVALS</span><h2>Owner applications</h2><p>Review restaurant administrator applications before granting access.</p><span className="feature-action">Review applications <span>↗</span></span></Link><Link to="/workspace/administrators" className="feature-card"><span className="feature-icon feature-icon-warm"><ShieldCheck size={20} /></span><span className="feature-step">05 / SECURITY</span><h2>Admin access</h2><p>Invite additional administrators. Public registration never grants admin access.</p><span className="feature-action">Invite administrator <span>↗</span></span></Link></>}
    </div> : <div className="role-welcome"><span className="feature-icon"><RoleIcon role={user.role} /></span><span className="eyebrow">YOUR ROLE</span><h2>{roleLabel(user.role)}</h2><p>Your account is active and connected to this restaurant. Role-specific service tools will be introduced in upcoming stages.</p><div className="role-line"><ShieldCheck size={17} /> Access is restricted to your assigned role</div></div>}
    <div className="foundation-note"><span>✳</span><p><strong>Stage 1 foundation</strong><br />Authentication, role controls, restaurant settings, and table records are connected to the live API.</p></div>
  </section>;
}

function RoleIcon({ role }) {
  if (role === 'chef') return <ChefHat size={20} />;
  if (role === 'waiter') return <CircleUserRound size={20} />;
  return <DoorOpen size={20} />;
}

export function StaffPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [staff, setStaff] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const loadStaff = () => api.get('/employees').then(({ data }) => setStaff(data.employees)).catch((requestError) => setError(getErrorMessage(requestError))).finally(() => setBusy(false));
  useEffect(() => { loadStaff(); }, []);

  const createStaff = async (event) => {
    event.preventDefault();
    setFormError('');
    setSaving(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    try {
      await api.post('/employees', payload);
      formElement.reset();
      notify('Invitation sent. The employee can verify their email and set a password.');
      await loadStaff();
    } catch (requestError) {
      setFormError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (id, status) => {
    try {
      if (status === 'active') await api.patch(`/employees/${id}/approve`);
      else await api.patch(`/employees/${id}/status`, { status });
      notify(status === 'active' ? 'Staff access approved.' : 'Staff access suspended.');
      await loadStaff();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };

  return <section>
    <div className="page-heading"><div><span className="eyebrow">PEOPLE & PERMISSIONS</span><h1>Staff management</h1><p>Invite your team and manage access to the restaurant workspace.</p></div><span className="heading-stamp"><Users size={18} /> STAFF DIRECTORY</span></div>
    {['administrator', 'owner', 'manager'].includes(user.role) && <form className="panel invite-panel" onSubmit={createStaff}>
      <div className="panel-title"><span className="feature-icon"><Plus size={19} /></span><div><h2>Invite a team member</h2><p>They’ll receive a secure invitation link to set up their account.</p></div></div>
      <div className="form-grid">
        <label className="form-field"><span>Full name</span><input name="name" required minLength="2" maxLength="100" placeholder="Team member name" /></label>
        <label className="form-field"><span>Work email</span><input name="email" required type="email" maxLength="254" placeholder="name@restaurant.com" /></label>
        <label className="form-field"><span>Employee number</span><input name="employeeNumber" required maxLength="40" placeholder="e.g. DF-014" /></label>
        <label className="form-field"><span>Role</span><select name="role" required defaultValue="waiter">{staffRoles.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}</select></label>
        <label className="form-field form-grid-wide"><span>Job title <small>OPTIONAL</small></span><input name="jobTitle" maxLength="80" placeholder="e.g. Evening shift lead" /></label>
      </div>
      <div className="panel-actions">{formError && <p className="field-error" role="alert">{formError}</p>}<button type="submit" className="button button-dark" disabled={saving}>{saving && <span className="spinner" />}Send invitation <Plus size={16} /></button></div>
    </form>}
    <div className="panel directory-panel">
      <div className="directory-heading"><div><h2>Team directory</h2><p>Restaurant owners and system administrators manage staff access.</p></div><span className="count-pill">{staff.length} {staff.length === 1 ? 'MEMBER' : 'MEMBERS'}</span></div>
      {error ? <div className="empty-state"><p>{error}</p><button className="text-button" type="button" onClick={() => { setBusy(true); setError(''); loadStaff(); }}>Try again</button></div> : busy ? <div className="skeleton-list"><span /><span /><span /></div> : staff.length === 0 ? <div className="empty-state"><Users size={23} /><strong>No staff accounts yet</strong><span>When your team is invited, they’ll appear here.</span></div> :       <div className="table-scroll"><table className="data-table"><thead><tr><th>TEAM MEMBER</th><th>ROLE</th><th>EMPLOYEE ID</th><th>ACCESS</th>{['administrator', 'owner'].includes(user.role) && <th />}</tr></thead><tbody>{staff.map((employee) => <tr key={employee.id}><td><div className="person-cell"><span className="avatar avatar-small">{employee.user?.name?.slice(0, 1).toUpperCase()}</span><span><strong>{employee.user?.name}</strong><small>{employee.user?.email}</small></span></div></td><td>{roleLabel(employee.user?.role || '')}</td><td>{employee.employeeNumber}</td><td><span className={`status-pill status-${employee.user?.status}`}>{employee.user?.status}</span></td>{['administrator', 'owner'].includes(user.role) && <td className="action-cell">{employee.user?.status === 'pending' ? <button className="text-button" onClick={() => setStatus(employee.id, 'active')}>Approve</button> : employee.user?.status === 'active' ? <button className="text-button text-danger" onClick={() => setStatus(employee.id, 'suspended')}>Suspend</button> : employee.user?.status === 'suspended' ? <button className="text-button" onClick={() => setStatus(employee.id, 'active')}>Reactivate</button> : null}</td>}</tr>)}</tbody></table></div>}
    </div>
  </section>;
}

export function RestaurantPage() {
  const { notify } = useToast();
  const [restaurant, setRestaurant] = useState(null);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    api.get('/restaurant').then(({ data }) => setRestaurant(data.restaurant)).catch((requestError) => setError(getErrorMessage(requestError))).finally(() => setBusy(false));
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    data.taxRate = Number(data.taxRate);
    try {
      const { data: response } = await api.patch('/restaurant', data);
      setRestaurant(response.restaurant);
      notify('Restaurant information saved.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  if (busy) return <LoadingPage />;
  if (error && !restaurant) return <section><PageTitle eyebrow="YOUR RESTAURANT" title="Restaurant details" /><div className="form-error">{error}</div><button className="button button-dark" type="button" onClick={() => window.location.reload()}>Reload details</button></section>;
  return <section><PageTitle eyebrow="YOUR RESTAURANT" title="Restaurant details" description="Keep the key information for your single restaurant up to date." />
    <form className="panel settings-panel" onSubmit={submit}>
      <div className="panel-title"><span className="feature-icon feature-icon-warm"><Building2 size={20} /></span><div><h2>Restaurant profile</h2><p>These details are used throughout your DineFlow workspace.</p></div></div>
      <div className="form-grid">
        <label className="form-field form-grid-wide"><span>Restaurant name</span><input name="name" required minLength="2" maxLength="120" defaultValue={restaurant.name} /></label>
        <label className="form-field form-grid-wide"><span>Street address</span><input name="address" maxLength="300" defaultValue={restaurant.address} placeholder="Street, city, postal code" /></label>
        <label className="form-field"><span>Contact email</span><input name="email" type="email" maxLength="254" defaultValue={restaurant.email} /></label>
        <label className="form-field"><span>Phone number</span><input name="phone" maxLength="30" defaultValue={restaurant.phone} /></label>
        <label className="form-field"><span>Currency code</span><input name="currency" required minLength="3" maxLength="3" defaultValue={restaurant.currency} /></label>
        <label className="form-field"><span>Tax rate <small>0–1</small></span><input name="taxRate" type="number" step="0.001" min="0" max="1" required defaultValue={restaurant.taxRate} /></label>
        <label className="form-field"><span>Timezone</span><input name="timezone" required maxLength="80" defaultValue={restaurant.timezone} /></label>
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="panel-actions"><span className="save-note"><ShieldCheck size={16} /> Only authorized staff can edit these details</span><button type="submit" className="button button-dark" disabled={saving}>{saving && <span className="spinner" />}Save restaurant details</button></div>
    </form>
  </section>;
}

export function TablesPage() {
  const { notify } = useToast();
  const [tables, setTables] = useState([]);
  const [waiters, setWaiters] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [sessionQr, setSessionQr] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const load = () => Promise.all([api.get('/tables'), api.get('/employees')])
    .then(([tableResponse, employeeResponse]) => {
      setTables(tableResponse.data.tables);
      setWaiters(employeeResponse.data.employees.filter((employee) => employee.user?.role === 'waiter' && employee.user.status === 'active'));
    })
    .catch((requestError) => setError(getErrorMessage(requestError)))
    .finally(() => setBusy(false));
  useEffect(() => { load(); }, []);

  const saveTable = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = Object.fromEntries(form.entries());
    payload.capacity = Number(payload.capacity);
    try {
      if (editingTable) await api.patch(`/tables/${editingTable._id}`, payload);
      else await api.post('/tables', payload);
      formElement.reset();
      notify(editingTable ? 'Dining table updated.' : 'Dining table added.');
      setEditingTable(null);
      await load();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (table, status) => {
    try {
      await api.patch(`/tables/${table._id}`, { status });
      notify(`Table ${table.label} marked ${status}.`);
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };

  const assignWaiter = async (table, assignedWaiter) => {
    try {
      await api.patch(`/tables/${table._id}`, { assignedWaiter: assignedWaiter || null });
      notify(`Table ${table.label} assignment updated.`);
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };

  const createSession = async (table) => {
    try {
      const { data } = await api.post(`/tables/${table._id}/session`, { expiresInMinutes: 360 });
      setSessionQr({ tableId: table._id, url: data.orderingUrl, expiresAt: data.session.expiresAt });
      notify(`Secure ordering QR is ready for table ${table.label}.`);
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
      setSessionQr((current) => current?.tableId === table._id ? null : current);
      notify(`Table ${table.label} moved to cleaning.`);
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };
  const requestSettlement = (table) => setConfirmation({
    title: `Settle table ${table.label}?`,
    description: 'This will close the active session and move the table to cleaning.',
    confirmLabel: 'Settle table',
    action: () => settleTable(table),
  });

  const confirmClean = async (table) => {
    try {
      await api.post(`/tables/${table._id}/clean`);
      notify(`Table ${table.label} is available.`);
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };

  const deleteTable = async (table) => {
    try {
      await api.delete(`/tables/${table._id}`);
      notify(`Table ${table.label} deleted.`);
      await load();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    }
  };
  const requestDeleteTable = (table) => setConfirmation({
    title: `Delete ${table.label}?`,
    description: 'This sample action cannot be undone.',
    confirmLabel: 'Delete table',
    action: () => deleteTable(table),
  });

  return <section><div className="page-heading"><div><span className="eyebrow">DINING ROOM SETUP</span><h1>Tables</h1><p>Set up your dining area and keep table status in sync.</p></div><span className="heading-stamp"><Table2 size={18} /> FLOOR PLAN FOUNDATION</span></div>
    <form className="panel table-add-panel" onSubmit={saveTable} key={editingTable?._id || 'new-table'}>
      <div className="panel-title"><span className="feature-icon feature-icon-soft"><Plus size={19} /></span><div><h2>{editingTable ? 'Edit dining table' : 'Add a dining table'}</h2><p>Every table receives a unique identity and a staff-rotated session QR.</p></div></div>
      <div className="table-form-grid"><label className="form-field"><span>Table label</span><input name="label" required maxLength="30" defaultValue={editingTable?.label || ''} placeholder="e.g. T-01" /></label><label className="form-field"><span>Seats</span><input name="capacity" type="number" min="1" max="30" required defaultValue={editingTable?.capacity || ''} placeholder="4" /></label><label className="form-field"><span>Location <small>OPTIONAL</small></span><input name="location" maxLength="80" defaultValue={editingTable?.location || ''} placeholder="e.g. Patio" /></label><button className="button button-dark table-submit" type="submit" disabled={saving}>{saving && <span className="spinner" />}{editingTable ? 'Save changes' : 'Add table'} <Plus size={16} /></button>{editingTable && <button className="text-button" type="button" onClick={() => setEditingTable(null)}>Cancel edit</button>}</div>
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
    <div className="table-card-grid">
      {busy ? <LoadingPage /> : tables.length === 0 ? <div className="panel empty-state"><Table2 size={24} /><strong>Your dining room is ready to take shape</strong><span>Add your first table to get started.</span></div> : tables.map((table) => <article className="table-card" key={table._id}>
        <div className="table-card-top"><span className={`status-dot status-dot-${table.status}`} /><span className={`status-pill status-${table.status}`}>{table.status.replace('_', ' ')}</span><div className="table-card-actions"><button className="icon-button" title={`Edit ${table.label}`} aria-label={`Edit ${table.label}`} onClick={() => { setEditingTable(table); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Pencil size={14} /></button><button className="icon-button icon-danger" title={`Delete ${table.label}`} aria-label={`Delete ${table.label}`} onClick={() => requestDeleteTable(table)}><Trash2 size={14} /></button></div></div>
        <span className="table-number">{table.label}</span><div className="table-card-meta"><span>{table.capacity} seats</span><span>{table.location || 'Dining room'}</span></div>
        <label className="form-field table-status-select"><span>Table status</span><select value={table.status} onChange={(event) => updateStatus(table, event.target.value)}><option value={table.status}>{table.status.replace('_', ' ')}</option>{['reserved', 'out_of_service', 'maintenance'].filter((status) => status !== table.status).map((status) => <option value={status} key={status}>{status.replace('_', ' ')}</option>)}</select></label>
        <label className="form-field table-status-select"><span>Assigned waiter</span><select value={table.assignedWaiter?._id || table.assignedWaiter || ''} onChange={(event) => assignWaiter(table, event.target.value)}><option value="">Unassigned</option>{waiters.map((waiter) => <option value={waiter.user.id} key={waiter.id}>{waiter.user.name}</option>)}</select></label>
        <div className="table-session-actions">
          {table.activeSession ? <><span className="table-session-expiry">Session active until {new Date(table.activeSession.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><button className="button button-light button-small" type="button" onClick={() => startSession(table)}><QrCode size={14} /> Rotate session QR</button><button className="text-button text-danger" type="button" onClick={() => requestSettlement(table)}><Receipt size={14} /> Settle & clean</button></>
            : table.status === 'cleaning' ? <button className="button button-dark button-small" type="button" onClick={() => confirmClean(table)}><Check size={14} /> Confirm cleaned</button>
              : <button className="button button-dark button-small" type="button" onClick={() => startSession(table)}><QrCode size={14} /> Start secure session</button>}
        </div>
        {sessionQr?.tableId === table._id && <div className="table-session-qr"><QRCodeSVG value={sessionQr.url} size={180} level="M" includeMargin /><strong>Rotating ordering QR</strong><span>Show this code to guests at the table. The code expires {new Date(sessionQr.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} or at settlement.</span><button className="text-button" type="button" onClick={() => setSessionQr(null)}>Hide QR</button></div>}
      </article>)}
    </div>
    <ConfirmationDialog open={Boolean(confirmation)} title={confirmation?.title} description={confirmation?.description} confirmLabel={confirmation?.confirmLabel} onCancel={() => setConfirmation(null)} onConfirm={async () => {
      const action = confirmation?.action;
      setConfirmation(null);
      await action?.();
    }} />
  </section>;
}

export function OwnerApplicationsPage() {
  const { notify } = useToast();
  const [applications, setApplications] = useState([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [rejecting, setRejecting] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadApplications = () => api.get('/auth/owner-applications')
    .then(({ data }) => setApplications(data.applications))
    .catch((requestError) => setError(getErrorMessage(requestError)))
    .finally(() => setBusy(false));
  useEffect(() => { loadApplications(); }, []);

  const approve = async (userId) => {
    setSaving(true);
    try {
      await api.patch(`/auth/owner-applications/${userId}/approve`);
      notify('Owner account approved.');
      await loadApplications();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  const reject = async () => {
    if (!rejecting) return;
    setSaving(true);
    try {
      await api.patch(`/auth/owner-applications/${rejecting}/reject`);
      notify('Owner application rejected.');
      setRejecting(null);
      await loadApplications();
    } catch (requestError) {
      notify(getErrorMessage(requestError), 'error');
    } finally {
      setSaving(false);
    }
  };

  return <section>
    <div className="page-heading"><div><span className="eyebrow">IDENTITY & ACCESS</span><h1>Owner applications</h1><p>Review restaurant details before granting owner access.</p></div><span className="heading-stamp"><Clock3 size={18} /> ADMIN REVIEW</span></div>
    <div className="panel owner-applications-panel">
      <div className="directory-heading"><div><h2>Pending applications</h2><p>Owner registrations are never activated by public signup.</p></div><span className="count-pill">{applications.length} PENDING</span></div>
      {error ? <div className="empty-state"><p>{error}</p><button className="text-button" type="button" onClick={() => { setBusy(true); setError(''); loadApplications(); }}>Try again</button></div>
        : busy ? <LoadingPage />
          : applications.length === 0 ? <div className="empty-state"><BadgeCheck size={24} /><strong>No applications to review</strong><span>Restaurant administrator applications will appear here.</span></div>
            : <div className="table-scroll"><table className="data-table"><thead><tr><th>APPLICANT</th><th>RESTAURANT</th><th>STATUS</th><th>SUBMITTED</th><th>ACTIONS</th></tr></thead><tbody>
              {applications.map((application) => {
                return <tr key={application.userId}>
                  <td><div className="person-cell"><span className="avatar avatar-small">{application.name.slice(0, 1).toUpperCase()}</span><span><strong>{application.name}</strong><small>{application.email}<br />{application.phone}</small></span></div></td>
                  <td><strong>{application.restaurantName}</strong><small className="table-subtext">{application.businessAddress || 'Address not provided'}</small></td>
                  <td><span className="status-pill status-pending">Pending review</span></td>
                  <td>{new Date(application.submittedAt).toLocaleDateString()}</td>
                  <td className="action-cell"><button type="button" className="text-button" disabled={saving} onClick={() => approve(application.userId)}>Approve</button><button type="button" className="text-button text-danger" disabled={saving} onClick={() => setRejecting(application.userId)}>Reject</button></td>
                </tr>;
              })}
            </tbody></table></div>}
    </div>
    {rejecting && <div className="confirm-backdrop" role="presentation"><section className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="reject-owner-title">
      <span className="feature-icon feature-icon-warm"><X size={19} /></span><h2 id="reject-owner-title">Reject this owner application?</h2><p>The account will be suspended and cannot sign in.</p>
      <div className="confirm-actions"><button type="button" className="button button-light" disabled={saving} onClick={() => setRejecting(null)}>Keep application</button><button type="button" className="button button-dark" disabled={saving} onClick={reject}>{saving && <span className="spinner" />}Reject application</button></div>
    </section></div>}
  </section>;
}

export function AdminAccountsPage() {
  const { notify } = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const inviteAdmin = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = Object.fromEntries(new FormData(formElement).entries());
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const { data } = await api.post('/auth/admin-accounts', form);
      setMessage(data.message);
      notify('Administrator invitation sent.');
      formElement.reset();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  return <section>
    <PageTitle eyebrow="SYSTEM SECURITY" title="Administrator access" description="Only signed-in administrators can create another administrator account." />
    <form className="panel admin-invite-panel" onSubmit={inviteAdmin}>
      <div className="panel-title"><span className="feature-icon feature-icon-warm"><ShieldCheck size={20} /></span><div><h2>Invite an administrator</h2><p>The invitee uses a secure setup link to create a password before signing in.</p></div></div>
      <div className="form-grid"><label className="form-field"><span>Full name</span><input name="name" required minLength="2" maxLength="100" placeholder="Administrator name" /></label><label className="form-field"><span>Email address</span><input name="email" required type="email" maxLength="254" placeholder="name@restaurant.com" /></label></div>
      {error && <p className="field-error" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}
      <div className="panel-actions"><span className="save-note"><ShieldCheck size={16} /> Role is assigned by the backend</span><button className="button button-dark" type="submit" disabled={saving}>{saving && <span className="spinner" />}Send administrator invite <UserPlus size={16} /></button></div>
    </form>
  </section>;
}

export function SettingsPage() {
  const { user } = useAuth();
  return <section><PageTitle eyebrow="WORKSPACE PREFERENCES" title="System settings" description="A single-restaurant workspace with clear access and account controls." /><div className="panel setting-info"><span className="feature-icon feature-icon-warm"><Settings2 size={20} /></span><div><h2>Restaurant environment</h2><p>DineFlow is configured for one restaurant. Restaurant identity, currency, timezone, and tax rate are managed in Restaurant details.</p><Link to="/workspace/restaurant" className="text-link">Open restaurant details ↗</Link></div></div><div className="panel setting-info"><span className="feature-icon"><ShieldCheck size={20} /></span><div><h2>Your access</h2><p>You are signed in as <strong>{user.email}</strong> with the <strong>{roleLabel(user.role)}</strong> role. Staff access is assigned by your system administrator.</p><span className="status-pill status-active">ACTIVE</span></div></div></section>;
}

function PageTitle({ eyebrow, title, description }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{description && <p>{description}</p>}</div></div>;
}

function LoadingPage() {
  return <div className="skeleton-list"><span /><span /><span /></div>;
}
