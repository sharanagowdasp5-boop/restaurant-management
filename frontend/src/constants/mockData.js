export const mockData = {
  reservations: [
    { id: 'RES-1042', guest: 'Avery Brooks', date: '2026-12-06', time: '18:30', party: 4, table: 'T-04', status: 'confirmed', phone: '+1 415 555 0142' },
    { id: 'RES-1043', guest: 'Jordan Lee', date: '2026-12-06', time: '19:00', party: 2, table: 'T-02', status: 'seated', phone: '+1 415 555 0186' },
    { id: 'RES-1044', guest: 'Morgan Patel', date: '2026-12-06', time: '19:30', party: 6, table: 'T-08', status: 'confirmed', phone: '+1 415 555 0122' },
    { id: 'RES-1045', guest: 'Casey Nguyen', date: '2026-12-06', time: '20:00', party: 3, table: 'T-05', status: 'requested', phone: '+1 415 555 0171' },
    { id: 'RES-1046', guest: 'Taylor Kim', date: '2026-12-07', time: '12:30', party: 5, table: 'T-07', status: 'confirmed', phone: '+1 415 555 0133' },
  ],
  waitlist: [
    { id: 'WL-208', guest: 'Sam Rivera', party: 2, joined: '18:42', wait: '12 min', status: 'waiting', phone: '+1 415 555 0168' },
    { id: 'WL-209', guest: 'Alex Chen', party: 4, joined: '18:51', wait: '3 min', status: 'waiting', phone: '+1 415 555 0119' },
    { id: 'WL-210', guest: 'Riley Shah', party: 3, joined: '18:53', wait: '1 min', status: 'notified', phone: '+1 415 555 0190' },
  ],
  inventory: [
    { id: 'INV-001', item: 'Heirloom tomatoes', category: 'Produce', stock: 18, unit: 'kg', reorderAt: 8, supplier: 'Green Valley Farms', status: 'in stock' },
    { id: 'INV-002', item: 'Arborio rice', category: 'Dry goods', stock: 6, unit: 'kg', reorderAt: 10, supplier: 'Market Pantry Co.', status: 'low stock' },
    { id: 'INV-003', item: 'Olive oil', category: 'Pantry', stock: 24, unit: 'L', reorderAt: 8, supplier: 'Olive & Oak', status: 'in stock' },
    { id: 'INV-004', item: 'Oat milk', category: 'Dairy alternatives', stock: 3, unit: 'cartons', reorderAt: 6, supplier: 'Market Pantry Co.', status: 'low stock' },
    { id: 'INV-005', item: 'Fresh basil', category: 'Produce', stock: 2, unit: 'kg', reorderAt: 3, supplier: 'Green Valley Farms', status: 'low stock' },
  ],
  ingredients: [
    { id: 'ING-01', item: 'Heirloom tomatoes', recipe: 'Garden tomato salad', unit: 'kg', onHand: 18, reserved: 4, status: 'available' },
    { id: 'ING-02', item: 'Fresh basil', recipe: 'Garden tomato salad', unit: 'kg', onHand: 2, reserved: 1, status: 'low stock' },
    { id: 'ING-03', item: 'Arborio rice', recipe: 'Wild mushroom risotto', unit: 'kg', onHand: 6, reserved: 3, status: 'low stock' },
  ],
  suppliers: [
    { id: 'SUP-01', supplier: 'Green Valley Farms', contact: 'Nina Foster', email: 'orders@greenvalley.example', leadTime: '1 day', status: 'active' },
    { id: 'SUP-02', supplier: 'Market Pantry Co.', contact: 'Dev Shah', email: 'hello@marketpantry.example', leadTime: '2 days', status: 'active' },
    { id: 'SUP-03', supplier: 'Olive & Oak', contact: 'Mia Santos', email: 'trade@oliveoak.example', leadTime: '4 days', status: 'active' },
  ],
  purchaseOrders: [
    { id: 'PO-301', supplier: 'Market Pantry Co.', lines: 4, total: '$284.60', created: '2026-12-05', status: 'awaiting approval' },
    { id: 'PO-300', supplier: 'Green Valley Farms', lines: 6, total: '$192.00', created: '2026-12-04', status: 'sent' },
    { id: 'PO-299', supplier: 'Olive & Oak', lines: 2, total: '$118.40', created: '2026-12-03', status: 'received' },
  ],
  complaints: [
    { id: 'CMP-804', guest: 'Guest at T-03', topic: 'Late entrée', opened: '18:35', owner: 'Mina · Manager', status: 'in progress' },
    { id: 'CMP-805', guest: 'Guest at T-06', topic: 'Dietary request', opened: '18:48', owner: 'Unassigned', status: 'new' },
    { id: 'CMP-806', guest: 'Online order #DF-208', topic: 'Missing side dish', opened: '17:59', owner: 'Jules · Manager', status: 'resolved' },
  ],
  hygiene: [
    { id: 'HYG-01', task: 'Sanitize prep surfaces', area: 'Main kitchen', due: '19:00', assigned: 'Kitchen team', status: 'due' },
    { id: 'HYG-02', task: 'Check cold storage temperature', area: 'Walk-in cooler', due: '19:15', assigned: 'Mina · Manager', status: 'complete' },
    { id: 'HYG-03', task: 'Refresh guest restroom', area: 'Guest area', due: '19:30', assigned: 'Floor team', status: 'due' },
  ],
  orders: [
    { id: 'DF-208', guest: 'Morgan P.', table: 'T-04', placed: '18:52', items: 3, total: '$68.50', status: 'preparing' },
    { id: 'DF-207', guest: 'Jordan L.', table: 'T-02', placed: '18:46', items: 2, total: '$42.00', status: 'ready' },
    { id: 'DF-206', guest: 'Casey N.', table: 'T-05', placed: '18:40', items: 4, total: '$91.25', status: 'new' },
    { id: 'DF-205', guest: 'Avery B.', table: 'T-01', placed: '18:31', items: 2, total: '$37.50', status: 'served' },
  ],
  tables: [
    { id: 'T-01', table: 'Table 01', area: 'Garden room', seats: 2, status: 'occupied', waiter: 'Jules' },
    { id: 'T-02', table: 'Table 02', area: 'Garden room', seats: 2, status: 'reserved', waiter: 'Mina' },
    { id: 'T-03', table: 'Table 03', area: 'Main dining', seats: 4, status: 'available', waiter: 'Jules' },
    { id: 'T-04', table: 'Table 04', area: 'Main dining', seats: 4, status: 'occupied', waiter: 'Sam' },
    { id: 'T-05', table: 'Table 05', area: 'Patio', seats: 4, status: 'cleaning', waiter: 'Mina' },
    { id: 'T-06', table: 'Table 06', area: 'Patio', seats: 6, status: 'available', waiter: 'Sam' },
  ],
  staff: [
    { id: 'EMP-14', name: 'Jules Martin', role: 'Waiter', shift: '10:00–18:00', status: 'on shift' },
    { id: 'EMP-18', name: 'Mina Shah', role: 'Manager', shift: '12:00–20:00', status: 'on shift' },
    { id: 'EMP-21', name: 'Sam Rivera', role: 'Chef', shift: '14:00–22:00', status: 'on shift' },
    { id: 'EMP-25', name: 'Ari Brooks', role: 'Cashier', shift: '16:00–22:00', status: 'on shift' },
  ],
  menuItems: [
    { id: 'MENU-01', item: 'Garden tomato salad', category: 'Small plates', price: '$16.00', station: 'Cold prep', status: 'available' },
    { id: 'MENU-02', item: 'Wild mushroom risotto', category: 'Mains', price: '$24.00', station: 'Main kitchen', status: 'available' },
    { id: 'MENU-03', item: 'Citrus-glazed salmon', category: 'Mains', price: '$29.00', station: 'Main kitchen', status: 'available' },
    { id: 'MENU-04', item: 'Roasted pear tart', category: 'Desserts', price: '$12.00', station: 'Dessert', status: 'available' },
  ],
  ownerApplications: [
    { id: 'APP-101', name: 'Jamie Brooks', restaurant: 'Cedar & Salt', submitted: '2026-12-05', status: 'pending review' },
    { id: 'APP-102', name: 'Avery Nguyen', restaurant: 'The Olive Table', submitted: '2026-12-04', status: 'pending review' },
  ],
  adminAccounts: [
    { id: 'ADM-01', name: 'DineFlow Administrator', email: 'admin@dineflow.demo', invited: '2026-10-12', status: 'active' },
    { id: 'ADM-02', name: 'Demo Operations Admin', email: 'operations@dineflow.demo', invited: '2026-11-18', status: 'invited' },
  ],
  bills: [
    { id: 'BILL-401', table: 'T-04', guest: 'Morgan P.', total: '$68.50', opened: '18:52', status: 'open' },
    { id: 'BILL-402', table: 'T-02', guest: 'Jordan L.', total: '$42.00', opened: '18:46', status: 'requested' },
    { id: 'BILL-403', table: 'T-01', guest: 'Avery B.', total: '$37.50', opened: '18:31', status: 'settled' },
  ],
  payments: [
    { id: 'PAY-901', reference: 'BILL-403', amount: '$37.50', method: 'Demo card', time: '18:38', status: 'recorded (demo)' },
    { id: 'PAY-900', reference: 'BILL-399', amount: '$54.00', method: 'Cash', time: '18:21', status: 'recorded (demo)' },
  ],
  refunds: [
    { id: 'REF-102', payment: 'PAY-882', amount: '$8.00', reason: 'Item unavailable', requested: '17:45', status: 'review required' },
  ],
  invoices: [
    { id: 'INV-501', guest: 'Avery Brooks', table: 'T-01', amount: '$37.50', issued: '18:38', status: 'ready to preview' },
    { id: 'INV-502', guest: 'Jordan Lee', table: 'T-02', amount: '$42.00', issued: '18:55', status: 'draft' },
  ],
  reservationsCustomer: [
    { id: 'RES-C31', date: '2026-12-12', time: '19:00', party: 2, occasion: 'Dinner', status: 'confirmed' },
    { id: 'RES-C32', date: '2026-12-20', time: '18:30', party: 4, occasion: 'Birthday', status: 'requested' },
  ],
  favorites: [
    { id: 'FAV-1', item: 'Wild mushroom risotto', category: 'Mains', price: '$24.00', status: 'saved' },
    { id: 'FAV-2', item: 'Roasted pear tart', category: 'Desserts', price: '$12.00', status: 'saved' },
  ],
  reviews: [
    { id: 'REV-11', dish: 'Garden tomato salad', rating: '5 / 5', date: '2026-11-28', status: 'published' },
    { id: 'REV-12', dish: 'Wild mushroom risotto', rating: '4 / 5', date: '2026-11-18', status: 'published' },
  ],
  support: [
    { id: 'SUP-110', topic: 'Update my reservation', opened: '2026-12-02', channel: 'Email', status: 'answered' },
    { id: 'SUP-111', topic: 'Allergen information', opened: '2026-12-05', channel: 'Web', status: 'open' },
  ],
  stations: [
    { id: 'ST-01', station: 'Main kitchen', tickets: 4, average: '14 min', status: 'active' },
    { id: 'ST-02', station: 'Dessert', tickets: 1, average: '8 min', status: 'active' },
    { id: 'ST-03', station: 'Beverages', tickets: 2, average: '4 min', status: 'active' },
  ],
  roles: [
    { id: 'ROLE-1', role: 'Manager', members: 2, access: 'Operations, reporting', status: 'active' },
    { id: 'ROLE-2', role: 'Waiter', members: 4, access: 'Tables, service', status: 'active' },
    { id: 'ROLE-3', role: 'Chef', members: 3, access: 'Kitchen display', status: 'active' },
    { id: 'ROLE-4', role: 'Cashier', members: 2, access: 'POS, billing', status: 'active' },
  ],
  permissions: [
    { id: 'PERM-1', permission: 'Manage menu', manager: 'Allowed', waiter: 'Not allowed', chef: 'Not allowed', status: 'reviewed' },
    { id: 'PERM-2', permission: 'Update order status', manager: 'Allowed', waiter: 'Allowed', chef: 'Station only', status: 'reviewed' },
    { id: 'PERM-3', permission: 'Issue refunds', manager: 'Review required', waiter: 'Not allowed', chef: 'Not allowed', status: 'review required' },
  ],
  audit: [
    { id: 'AUD-804', event: 'Menu item availability changed', actor: 'Mina Shah', time: '18:44', detail: 'Roasted cauliflower · unavailable', status: 'recorded' },
    { id: 'AUD-803', event: 'Order approved', actor: 'Jules Martin', time: '18:39', detail: 'Order DF-205 · Table 01', status: 'recorded' },
    { id: 'AUD-802', event: 'Staff invitation sent', actor: 'Mina Shah', time: '17:58', detail: 'New waiter invitation', status: 'recorded' },
  ],
  settings: [
    { id: 'CFG-01', setting: 'Restaurant name', value: 'DineFlow Table', area: 'Profile', status: 'configured' },
    { id: 'CFG-02', setting: 'Dining currency', value: 'USD', area: 'Billing', status: 'configured' },
    { id: 'CFG-03', setting: 'Tax display', value: 'Shown at checkout', area: 'Billing', status: 'configured' },
  ],
};

export const demoMenu = [
  { id: 'food-1', name: 'Garden tomato salad', category: 'Small plates', price: 16, description: 'Heirloom tomatoes, basil, whipped ricotta, toasted sourdough.', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=80', dietary: 'Vegetarian', options: ['Add grilled sourdough', 'Skip ricotta'] },
  { id: 'food-2', name: 'Wild mushroom risotto', category: 'Mains', price: 24, description: 'Arborio rice, forest mushrooms, aged parmesan, fresh herbs.', image: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&w=900&q=80', dietary: 'Vegetarian', options: ['Extra parmesan', 'Vegan preparation'] },
  { id: 'food-3', name: 'Citrus-glazed salmon', category: 'Mains', price: 29, description: 'Line-caught salmon, lemon, tender greens, crisp potatoes.', image: 'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=80', dietary: 'Gluten free', options: ['Well done', 'Sauce on the side'] },
  { id: 'food-4', name: 'Roasted pear tart', category: 'Desserts', price: 12, description: 'Warm pear, flaky pastry, vanilla cream, toasted hazelnut.', image: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=80', dietary: 'Vegetarian', options: ['Add vanilla cream', 'No hazelnut'] },
];
