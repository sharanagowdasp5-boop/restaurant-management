import assert from 'node:assert/strict';
import test from 'node:test';
import { getScreensForRole, screenDefinitions } from '../src/constants/workspaceModules.js';
import { roleRoutes } from '../src/routes/roleRoutes.js';

test('role workspaces expose their own operational screens', () => {
  const managerScreens = getScreensForRole('manager').map((screen) => screen.key);
  const waiterScreens = getScreensForRole('waiter').map((screen) => screen.key);
  const chefScreens = getScreensForRole('chef').map((screen) => screen.key);
  const cashierScreens = getScreensForRole('cashier').map((screen) => screen.key);
  const adminScreens = getScreensForRole('administrator').map((screen) => screen.key);

  assert.ok(managerScreens.includes('inventory'));
  assert.ok(waiterScreens.includes('customerRequests'));
  assert.ok(chefScreens.includes('allergyWarnings'));
  assert.ok(cashierScreens.includes('billing'));
  assert.ok(adminScreens.includes('permissions'));
  assert.equal(waiterScreens.includes('inventory'), false);
});

test('every configured workspace screen has columns and a seeded mock collection', () => {
  for (const screen of Object.values(screenDefinitions)) {
    assert.ok(Array.isArray(screen.columns), `${screen.title} needs table columns`);
    assert.ok(screen.collection, `${screen.title} needs a mock collection`);
  }
});

test('customer navigation includes the requested ordering and account journeys', () => {
  const paths = roleRoutes.customer.map((route) => route.path);
  for (const path of ['/customer/menu', '/customer/cart', '/customer/orders', '/customer/reservations', '/customer/favorites', '/customer/profile', '/customer/support']) {
    assert.ok(paths.includes(path), `${path} should be linked from the customer navigation`);
  }
});
