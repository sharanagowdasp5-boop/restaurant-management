export const roleRoutes = {
  customer: [
    { path: '/customer', label: 'Overview', group: 'My dining' },
    { path: '/customer/menu', label: 'Browse menu', group: 'My dining' },
    { path: '/customer/cart', label: 'Cart', group: 'My dining' },
    { path: '/customer/orders', label: 'Order history', group: 'My dining' },
    { path: '/customer/tracking', label: 'Live order tracking', group: 'My dining' },
    { path: '/customer/reservations', label: 'Reservations', group: 'My dining' },
    { path: '/customer/favorites', label: 'Favorites', group: 'Account' },
    { path: '/customer/rewards', label: 'Rewards', group: 'Account' },
    { path: '/customer/reviews', label: 'Reviews', group: 'Account' },
    { path: '/customer/profile', label: 'My profile', group: 'Account' },
    { path: '/customer/support', label: 'Customer support', group: 'Account' },
    { path: '/customer/requests', label: 'Waiter requests', group: 'Account' },
    { path: '/customer/settings', label: 'Settings', group: 'Account' },
  ],
};

export const roleHome = {
  customer: '/customer',
  waiter: '/workspace/service',
  chef: '/workspace/kitchen',
  cashier: '/workspace/cashier/pos',
  manager: '/workspace',
  owner: '/workspace',
  administrator: '/workspace',
};
