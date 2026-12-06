const managementRoles = ['administrator', 'owner', 'manager'];
const serviceRoles = [...managementRoles, 'waiter'];
const cashierRoles = [...managementRoles, 'cashier'];
const kitchenRoles = [...managementRoles, 'chef'];
const adminRoles = ['administrator'];

export const workspaceScreens = [
  { path: 'reservations', key: 'reservations', label: 'Reservations', group: 'Operations', roles: managementRoles },
  { path: 'walk-ins', key: 'walkIns', label: 'Walk-ins & waitlist', group: 'Operations', roles: serviceRoles },
  { path: 'floor-plan', key: 'floorPlan', label: 'Floor plan', group: 'Operations', roles: managementRoles },
  { path: 'inventory', key: 'inventory', label: 'Inventory', group: 'Stock & care', roles: managementRoles },
  { path: 'ingredients', key: 'ingredients', label: 'Ingredients', group: 'Stock & care', roles: managementRoles },
  { path: 'suppliers', key: 'suppliers', label: 'Suppliers', group: 'Stock & care', roles: managementRoles },
  { path: 'purchase-orders', key: 'purchaseOrders', label: 'Purchase orders', group: 'Stock & care', roles: managementRoles },
  { path: 'complaints', key: 'complaints', label: 'Guest care', group: 'Stock & care', roles: serviceRoles },
  { path: 'hygiene', key: 'hygiene', label: 'Hygiene records', group: 'Stock & care', roles: managementRoles },
  { path: 'reports', key: 'reports', label: 'Reports & analytics', group: 'Insights', roles: managementRoles },
  { path: 'waiter/tables', key: 'assignedTables', label: 'Assigned tables', group: 'Floor service', roles: ['waiter'] },
  { path: 'waiter/requests', key: 'customerRequests', label: 'Customer requests', group: 'Floor service', roles: ['waiter'] },
  { path: 'waiter/bills', key: 'billRequests', label: 'Bill requests', group: 'Floor service', roles: ['waiter'] },
  { path: 'kitchen/stations', key: 'kitchenStations', label: 'Kitchen stations', group: 'Kitchen', roles: kitchenRoles },
  { path: 'kitchen/timers', key: 'kitchenTimers', label: 'Preparation timers', group: 'Kitchen', roles: kitchenRoles },
  { path: 'kitchen/allergens', key: 'allergyWarnings', label: 'Allergy warnings', group: 'Kitchen', roles: kitchenRoles },
  { path: 'cashier/pos', key: 'pos', label: 'Point of sale', group: 'Cashier', roles: cashierRoles },
  { path: 'cashier/manual-order', key: 'manualOrders', label: 'Manual orders', group: 'Cashier', roles: cashierRoles },
  { path: 'cashier/table-selection', key: 'tableSelection', label: 'Table selection', group: 'Cashier', roles: cashierRoles },
  { path: 'cashier/billing', key: 'billing', label: 'Billing & split bill', group: 'Cashier', roles: cashierRoles },
  { path: 'cashier/payments', key: 'payments', label: 'Payment records', group: 'Cashier', roles: cashierRoles },
  { path: 'cashier/refunds', key: 'refunds', label: 'Refund review', group: 'Cashier', roles: cashierRoles },
  { path: 'cashier/invoices', key: 'invoices', label: 'Invoices & receipts', group: 'Cashier', roles: cashierRoles },
  { path: 'admin/roles', key: 'roles', label: 'Role management', group: 'Administration', roles: adminRoles },
  { path: 'admin/permissions', key: 'permissions', label: 'Permissions', group: 'Administration', roles: adminRoles },
  { path: 'admin/audit', key: 'audit', label: 'Audit log', group: 'Administration', roles: adminRoles },
  { path: 'admin/configuration', key: 'configuration', label: 'Restaurant configuration', group: 'Administration', roles: adminRoles },
];

const commonColumns = {
  reservations: [
    { key: 'id', label: 'Reservation' }, { key: 'guest', label: 'Guest' }, { key: 'date', label: 'Date' },
    { key: 'time', label: 'Time' }, { key: 'party', label: 'Party' }, { key: 'table', label: 'Table' }, { key: 'status', label: 'Status' },
  ],
  waitlist: [
    { key: 'id', label: 'Entry' }, { key: 'guest', label: 'Guest' }, { key: 'party', label: 'Party' },
    { key: 'joined', label: 'Joined' }, { key: 'wait', label: 'Wait' }, { key: 'status', label: 'Status' },
  ],
  inventory: [
    { key: 'item', label: 'Ingredient' }, { key: 'category', label: 'Category' }, { key: 'stock', label: 'On hand' },
    { key: 'unit', label: 'Unit' }, { key: 'reorderAt', label: 'Reorder at' }, { key: 'supplier', label: 'Supplier' }, { key: 'status', label: 'Status' },
  ],
  ingredients: [
    { key: 'item', label: 'Ingredient' }, { key: 'recipe', label: 'Used in' }, { key: 'onHand', label: 'On hand' },
    { key: 'reserved', label: 'Reserved' }, { key: 'unit', label: 'Unit' }, { key: 'status', label: 'Status' },
  ],
  suppliers: [
    { key: 'supplier', label: 'Supplier' }, { key: 'contact', label: 'Contact' }, { key: 'email', label: 'Email' },
    { key: 'leadTime', label: 'Lead time' }, { key: 'status', label: 'Status' },
  ],
  purchaseOrders: [
    { key: 'id', label: 'Order' }, { key: 'supplier', label: 'Supplier' }, { key: 'lines', label: 'Lines' },
    { key: 'total', label: 'Total' }, { key: 'created', label: 'Created' }, { key: 'status', label: 'Status' },
  ],
  complaints: [
    { key: 'id', label: 'Case' }, { key: 'guest', label: 'Guest' }, { key: 'topic', label: 'Topic' },
    { key: 'opened', label: 'Opened' }, { key: 'owner', label: 'Assigned to' }, { key: 'status', label: 'Status' },
  ],
  hygiene: [
    { key: 'task', label: 'Checklist item' }, { key: 'area', label: 'Area' }, { key: 'due', label: 'Due' },
    { key: 'assigned', label: 'Assigned to' }, { key: 'status', label: 'Status' },
  ],
  orders: [
    { key: 'id', label: 'Order' }, { key: 'guest', label: 'Guest' }, { key: 'table', label: 'Table' },
    { key: 'placed', label: 'Placed' }, { key: 'items', label: 'Items' }, { key: 'total', label: 'Total' }, { key: 'status', label: 'Status' },
  ],
  tables: [
    { key: 'table', label: 'Table' }, { key: 'area', label: 'Area' }, { key: 'seats', label: 'Seats' },
    { key: 'waiter', label: 'Assigned to' }, { key: 'status', label: 'Status' },
  ],
  bills: [
    { key: 'id', label: 'Bill' }, { key: 'table', label: 'Table' }, { key: 'guest', label: 'Guest' },
    { key: 'total', label: 'Total' }, { key: 'opened', label: 'Opened' }, { key: 'status', label: 'Status' },
  ],
  payments: [
    { key: 'id', label: 'Record' }, { key: 'reference', label: 'Reference' }, { key: 'amount', label: 'Amount' },
    { key: 'method', label: 'Method' }, { key: 'time', label: 'Time' }, { key: 'status', label: 'Status' },
  ],
  refunds: [
    { key: 'id', label: 'Request' }, { key: 'payment', label: 'Payment' }, { key: 'amount', label: 'Amount' },
    { key: 'reason', label: 'Reason' }, { key: 'requested', label: 'Requested' }, { key: 'status', label: 'Status' },
  ],
  invoices: [
    { key: 'id', label: 'Invoice' }, { key: 'guest', label: 'Guest' }, { key: 'table', label: 'Table' },
    { key: 'amount', label: 'Amount' }, { key: 'issued', label: 'Issued' }, { key: 'status', label: 'Status' },
  ],
  reservationsCustomer: [
    { key: 'date', label: 'Date' }, { key: 'time', label: 'Time' }, { key: 'party', label: 'Guests' },
    { key: 'occasion', label: 'Occasion' }, { key: 'status', label: 'Status' },
  ],
  favorites: [
    { key: 'item', label: 'Dish' }, { key: 'category', label: 'Category' }, { key: 'price', label: 'Price' }, { key: 'status', label: 'Status' },
  ],
  reviews: [
    { key: 'dish', label: 'Dish' }, { key: 'rating', label: 'Rating' }, { key: 'date', label: 'Date' }, { key: 'status', label: 'Status' },
  ],
  support: [
    { key: 'id', label: 'Ticket' }, { key: 'topic', label: 'Topic' }, { key: 'opened', label: 'Opened' },
    { key: 'channel', label: 'Channel' }, { key: 'status', label: 'Status' },
  ],
  stations: [
    { key: 'station', label: 'Station' }, { key: 'tickets', label: 'Open tickets' }, { key: 'average', label: 'Average prep' }, { key: 'status', label: 'Status' },
  ],
  roles: [
    { key: 'role', label: 'Role' }, { key: 'members', label: 'Members' }, { key: 'access', label: 'Access summary' }, { key: 'status', label: 'Status' },
  ],
  permissions: [
    { key: 'permission', label: 'Permission' }, { key: 'manager', label: 'Manager' },
    { key: 'waiter', label: 'Waiter' }, { key: 'chef', label: 'Chef' }, { key: 'status', label: 'Review' },
  ],
  audit: [
    { key: 'event', label: 'Event' }, { key: 'actor', label: 'Team member' }, { key: 'time', label: 'Time' },
    { key: 'detail', label: 'Details' }, { key: 'status', label: 'Status' },
  ],
  settings: [
    { key: 'setting', label: 'Setting' }, { key: 'value', label: 'Current value' },
    { key: 'area', label: 'Area' }, { key: 'status', label: 'Status' },
  ],
  staff: [
    { key: 'name', label: 'Team member' }, { key: 'role', label: 'Role' }, { key: 'shift', label: 'Shift' }, { key: 'status', label: 'Status' },
  ],
};

export const screenDefinitions = {
  reservations: { title: 'Reservations', description: 'Manage tonight’s bookings and guest notes.', collection: 'reservations', primaryAction: 'Add reservation', fields: [{ key: 'guest', label: 'Guest name' }, { key: 'date', label: 'Date', type: 'date' }, { key: 'time', label: 'Time', type: 'time' }, { key: 'party', label: 'Party size', type: 'number' }, { key: 'table', label: 'Table' }], cycle: ['requested', 'confirmed', 'seated', 'completed'], columns: commonColumns.reservations },
  walkIns: { title: 'Walk-ins & waitlist', description: 'Welcome walk-in guests and keep the wait transparent.', collection: 'waitlist', primaryAction: 'Add to waitlist', fields: [{ key: 'guest', label: 'Guest name' }, { key: 'party', label: 'Party size', type: 'number' }, { key: 'phone', label: 'Mobile number' }], cycle: ['waiting', 'notified', 'seated'], columns: commonColumns.waitlist },
  floorPlan: { title: 'Floor plan', description: 'Review table availability, sections, and waiter assignments.', collection: 'tables', cycle: ['available', 'reserved', 'occupied', 'cleaning'], columns: commonColumns.tables },
  inventory: { title: 'Inventory', description: 'Track stock and identify ingredients to reorder.', collection: 'inventory', primaryAction: 'Add stock item', fields: [{ key: 'item', label: 'Item name' }, { key: 'category', label: 'Category' }, { key: 'stock', label: 'On hand', type: 'number' }, { key: 'unit', label: 'Unit' }, { key: 'reorderAt', label: 'Reorder at', type: 'number' }], cycle: ['in stock', 'low stock', 'out of stock'], columns: commonColumns.inventory },
  ingredients: { title: 'Ingredients', description: 'See ingredient availability and recipe usage at a glance.', collection: 'ingredients', primaryAction: 'Add ingredient', fields: [{ key: 'item', label: 'Ingredient' }, { key: 'recipe', label: 'Recipe' }, { key: 'onHand', label: 'On hand', type: 'number' }, { key: 'unit', label: 'Unit' }], cycle: ['available', 'low stock', 'out of stock'], columns: commonColumns.ingredients },
  suppliers: { title: 'Suppliers', description: 'Keep trusted supplier contacts and delivery times close.', collection: 'suppliers', primaryAction: 'Add supplier', fields: [{ key: 'supplier', label: 'Supplier name' }, { key: 'contact', label: 'Contact' }, { key: 'email', label: 'Email', type: 'email' }, { key: 'leadTime', label: 'Lead time' }], cycle: ['active', 'review'], columns: commonColumns.suppliers },
  purchaseOrders: { title: 'Purchase orders', description: 'Review draft orders before marking them sent or received.', collection: 'purchaseOrders', primaryAction: 'Create purchase order', fields: [{ key: 'supplier', label: 'Supplier' }, { key: 'lines', label: 'Line items', type: 'number' }, { key: 'total', label: 'Estimated total' }], cycle: ['draft', 'awaiting approval', 'sent', 'received'], columns: commonColumns.purchaseOrders },
  complaints: { title: 'Guest care', description: 'Follow up on service issues with a clear owner and status.', collection: 'complaints', primaryAction: 'Log guest concern', fields: [{ key: 'guest', label: 'Guest or table' }, { key: 'topic', label: 'Concern' }, { key: 'owner', label: 'Assigned to' }], cycle: ['new', 'in progress', 'resolved'], columns: commonColumns.complaints },
  hygiene: { title: 'Hygiene records', description: 'Keep recurring checks visible for every restaurant area.', collection: 'hygiene', primaryAction: 'Add checklist item', fields: [{ key: 'task', label: 'Checklist item' }, { key: 'area', label: 'Area' }, { key: 'due', label: 'Due time', type: 'time' }, { key: 'assigned', label: 'Assigned to' }], cycle: ['due', 'complete'], columns: commonColumns.hygiene },
  reports: { title: 'Reports & analytics', description: 'A quick, demo-only view of restaurant performance.', collection: 'orders', columns: commonColumns.orders },
  assignedTables: { title: 'Assigned tables', description: 'Keep your section and current table state in view.', collection: 'tables', cycle: ['available', 'occupied', 'cleaning'], columns: commonColumns.tables },
  customerRequests: { title: 'Customer requests', description: 'Respond to requests from guests currently dining.', collection: 'complaints', cycle: ['new', 'in progress', 'resolved'], columns: commonColumns.complaints },
  billRequests: { title: 'Bill requests', description: 'Review table bill requests and coordinate settlement.', collection: 'bills', cycle: ['open', 'requested', 'ready', 'settled'], columns: commonColumns.bills },
  kitchenStations: { title: 'Kitchen stations', description: 'Balance ticket volume across the kitchen stations.', collection: 'stations', cycle: ['active', 'paused'], columns: commonColumns.stations },
  kitchenTimers: { title: 'Preparation timers', description: 'Track active preparation work and update ticket progress.', collection: 'orders', cycle: ['new', 'preparing', 'ready', 'served'], columns: commonColumns.orders },
  allergyWarnings: { title: 'Allergy warnings', description: 'Review dietary notes with care before a dish leaves the pass.', collection: 'orders', cycle: ['new', 'checked'], columns: commonColumns.orders },
  pos: { title: 'Point of sale', description: 'Start a demo ticket and review the sample open bills.', collection: 'bills', primaryAction: 'Create demo ticket', fields: [{ key: 'table', label: 'Table' }, { key: 'guest', label: 'Guest name' }, { key: 'total', label: 'Estimated total' }], cycle: ['open', 'draft'], columns: commonColumns.bills, demo: true },
  manualOrders: { title: 'Manual orders', description: 'Create a sample counter or phone order for practice.', collection: 'orders', primaryAction: 'Create demo order', fields: [{ key: 'guest', label: 'Guest name' }, { key: 'table', label: 'Order type or table' }, { key: 'items', label: 'Number of items', type: 'number' }, { key: 'total', label: 'Estimated total' }], cycle: ['new', 'preparing', 'ready'], columns: commonColumns.orders, demo: true },
  tableSelection: { title: 'Table selection', description: 'Choose a table and check its demo availability.', collection: 'tables', cycle: ['available', 'reserved', 'occupied'], columns: commonColumns.tables, demo: true },
  billing: { title: 'Billing & split bill', description: 'Review sample bills and prepare a demo split breakdown.', collection: 'bills', cycle: ['open', 'requested', 'ready', 'settled'], columns: commonColumns.bills, demo: true },
  payments: { title: 'Payment records', description: 'Demo records only. No payment is processed or collected here.', collection: 'payments', columns: commonColumns.payments, demo: true },
  refunds: { title: 'Refund review', description: 'Review sample refund requests. No money movement occurs in this demo.', collection: 'refunds', cycle: ['review required', 'approved for demo review', 'declined'], columns: commonColumns.refunds, demo: true },
  invoices: { title: 'Invoices & receipts', description: 'Preview sample receipts. Downloaded records are clearly marked demo.', collection: 'invoices', cycle: ['draft', 'ready to preview', 'previewed'], columns: commonColumns.invoices, demo: true },
  roles: { title: 'Role management', description: 'Review the single-restaurant role model for this workspace.', collection: 'roles', cycle: ['active', 'review'], columns: commonColumns.roles },
  permissions: { title: 'Permissions', description: 'Inspect example permissions; backend authorization remains authoritative.', collection: 'permissions', cycle: ['reviewed', 'review required'], columns: commonColumns.permissions },
  audit: { title: 'Audit log', description: 'Review recent sample workspace activity.', collection: 'audit', columns: commonColumns.audit },
  configuration: { title: 'Restaurant configuration', description: 'Review restaurant settings without changing backend configuration.', collection: 'settings', cycle: ['configured', 'review'], columns: commonColumns.settings },
  staff: { title: 'Staff accounts', description: 'Review example team members and their current shift status.', collection: 'staff', primaryAction: 'Add demo teammate', fields: [{ key: 'name', label: 'Name' }, { key: 'role', label: 'Role' }, { key: 'shift', label: 'Shift' }], cycle: ['on shift', 'off shift'], columns: commonColumns.staff },
  menuManagement: { title: 'Menu management', description: 'Preview sample dishes, prices, and kitchen stations.', collection: 'menuItems', primaryAction: 'Add sample menu item', fields: [{ key: 'item', label: 'Dish name' }, { key: 'category', label: 'Category' }, { key: 'price', label: 'Price' }, { key: 'station', label: 'Kitchen station' }], cycle: ['available', 'unavailable'], columns: [{ key: 'item', label: 'Dish' }, { key: 'category', label: 'Category' }, { key: 'price', label: 'Price' }, { key: 'station', label: 'Station' }, { key: 'status', label: 'Availability' }] },
  restaurantDetails: { title: 'Restaurant details', description: 'Preview single-restaurant settings using sample values.', collection: 'settings', primaryAction: 'Add setting preview', fields: [{ key: 'setting', label: 'Setting' }, { key: 'value', label: 'Value' }, { key: 'area', label: 'Area' }], cycle: ['configured', 'review'], columns: commonColumns.settings },
  ownerApplications: { title: 'Owner applications', description: 'Review sample restaurant administrator applications.', collection: 'ownerApplications', cycle: ['pending review', 'approved (demo)', 'declined (demo)'], columns: [{ key: 'id', label: 'Application' }, { key: 'name', label: 'Applicant' }, { key: 'restaurant', label: 'Restaurant' }, { key: 'submitted', label: 'Submitted' }, { key: 'status', label: 'Status' }] },
  adminAccounts: { title: 'Administrator accounts', description: 'Review example internal administrator invitations.', collection: 'adminAccounts', primaryAction: 'Invite demo admin', fields: [{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email', type: 'email' }, { key: 'invited', label: 'Invite date', type: 'date' }], cycle: ['invited', 'active', 'suspended'], columns: [{ key: 'name', label: 'Administrator' }, { key: 'email', label: 'Email' }, { key: 'invited', label: 'Invited' }, { key: 'status', label: 'Status' }] },
  service: { title: 'Floor service', description: 'Review sample orders and the current service queue.', collection: 'orders', cycle: ['new', 'preparing', 'ready', 'served'], columns: commonColumns.orders },
  kitchenDisplay: { title: 'Kitchen display', description: 'Sample tickets for kitchen practice; live order synchronization is not connected.', collection: 'orders', cycle: ['new', 'preparing', 'ready'], columns: commonColumns.orders, demo: true },
  customerReservations: { title: 'My reservations', description: 'Manage upcoming visits and request a new table.', collection: 'reservationsCustomer', primaryAction: 'Request reservation', fields: [{ key: 'date', label: 'Date', type: 'date' }, { key: 'time', label: 'Time', type: 'time' }, { key: 'party', label: 'Guests', type: 'number' }, { key: 'occasion', label: 'Occasion' }], cycle: ['requested', 'confirmed', 'cancelled'], columns: commonColumns.reservationsCustomer },
  favorites: { title: 'My favorites', description: 'Keep the dishes you love close for your next visit.', collection: 'favorites', cycle: ['saved', 'removed'], columns: commonColumns.favorites },
  rewards: { title: 'Rewards & loyalty', description: 'Demo points preview. Rewards are not redeemable in this frontend stage.', collection: 'favorites', columns: commonColumns.favorites, demo: true },
  reviews: { title: 'My reviews', description: 'Share feedback about dishes you have enjoyed.', collection: 'reviews', primaryAction: 'Write a review', fields: [{ key: 'dish', label: 'Dish' }, { key: 'rating', label: 'Rating (1–5)' }, { key: 'date', label: 'Visit date', type: 'date' }], cycle: ['draft', 'published'], columns: commonColumns.reviews },
  support: { title: 'Customer support', description: 'Track your questions and restaurant follow-ups.', collection: 'support', primaryAction: 'Open support request', fields: [{ key: 'topic', label: 'What can we help with?' }, { key: 'channel', label: 'Preferred contact' }], cycle: ['open', 'answered', 'closed'], columns: commonColumns.support },
  serviceRequests: { title: 'Waiter requests', description: 'Review service requests from your active table session.', collection: 'complaints', cycle: ['new', 'in progress', 'resolved'], columns: commonColumns.complaints },
  customerSettings: { title: 'Settings', description: 'Demo preferences for your DineFlow customer experience.', collection: 'settings', cycle: ['configured', 'review'], columns: commonColumns.settings },
};

export function getScreensForRole(role) {
  return workspaceScreens.filter((screen) => screen.roles.includes(role));
}
