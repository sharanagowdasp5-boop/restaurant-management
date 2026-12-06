import test from 'node:test';
import assert from 'node:assert/strict';
import { User, DiningTable, TableSession, Customer, Employee, Restaurant, FoodCategory, FoodItem, Reservation, AuditLog } from '../src/models.js';
import { MenuItem } from '../src/models/MenuItem.js';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import { createOtp, hashOtp, verifyOtp } from '../src/utils/otp.js';
import { authorize } from '../src/middleware/authorize.js';
import nodemailer from 'nodemailer';

test('password hashing stores a non-reversible hash and verifies credentials', async () => {
  const hash = await hashPassword('DineFlowTest2026!');
  assert.notEqual(hash, 'DineFlowTest2026!');
  assert.equal(await verifyPassword('DineFlowTest2026!', hash), true);
  assert.equal(await verifyPassword('incorrect-password', hash), false);
  assert.throws(() => hashPassword('a'.repeat(71) + 'é'), /72 UTF-8 bytes/);
});

test('one-time codes are six digits and only verify against their matching hash', () => {
  const code = createOtp();
  const digest = hashOtp(code);
  assert.match(code, /^\d{6}$/);
  assert.equal(verifyOtp(code, digest), true);
  assert.equal(verifyOtp(code === '100000' ? '100001' : '100000', digest), false);
});

test('user role defaults to customer and privileged roles are constrained', () => {
  const customer = new User({ name: 'A User', email: 'a@example.com', passwordHash: 'hash' });
  assert.equal(customer.role, 'customer');
  assert.equal(customer.status, 'pending');
  const invalid = new User({ name: 'A User', email: 'a@example.com', passwordHash: 'hash', role: 'owner' });
  assert.ok(invalid.validateSync().errors.role);
});

test('table model rejects invalid capacity and enforces known status values', () => {
  const invalidCapacity = new DiningTable({ label: 'T-1', capacity: 0 });
  assert.ok(invalidCapacity.validateSync().errors.capacity);
  const invalidStatus = new DiningTable({ label: 'T-1', capacity: 4, status: 'closed' });
  assert.ok(invalidStatus.validateSync().errors.status);
});

test('stage-one data models map to separate MongoDB collections', () => {
  const models = [User, Customer, Employee, Restaurant, DiningTable, TableSession, FoodCategory, FoodItem, Reservation, AuditLog];
  assert.equal(new Set(models.map((entry) => entry.collection.name)).size, 10);
  assert.equal(MenuItem, FoodItem);
  assert.equal(User.schema.path('email').options.unique, true);
  assert.equal(Employee.schema.path('user').options.unique, true);
  assert.equal(TableSession.schema.path('table').options.ref, 'DiningTable');
});

test('role authorization denies missing and disallowed roles', () => {
  for (const user of [undefined, { role: 'waiter' }]) {
    let received;
    authorize('administrator')({ user }, {}, (error) => { received = error; });
    assert.equal(received.statusCode, 403);
  }
  let nextCalled = false;
  authorize('administrator')({ user: { role: 'administrator' } }, {}, (error) => {
    assert.equal(error, undefined);
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test('health and protected API routes are reachable without exposing data', async (t) => {
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/dineflow-test';
  process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-dineflow-tests';
  process.env.NODE_ENV = 'test';
  process.env.SMTP_HOST = 'smtp.test';
  process.env.SMTP_USER = 'test-user';
  process.env.SMTP_PASSWORD = 'test-password';
  const { app } = await import('../src/app.js');
  const saved = {
    userExists: User.exists,
    userCreate: User.create,
    userFindOne: User.findOne,
    userFindById: User.findById,
    customerCreate: Customer.create,
    createTransport: nodemailer.createTransport,
  };
  const sentEmails = [];
  const user = {
    id: '0123456789abcdef01234567',
    name: 'Test Customer',
    email: 'customer@example.com',
    role: 'customer',
    status: 'pending',
    save: async function save() { return this; },
  };
  User.exists = async () => false;
  User.create = async (details) => {
    Object.assign(user, details);
    return user;
  };
  User.findOne = () => ({ select: async () => user });
  User.findById = () => ({ select: async () => user });
  Customer.create = async () => ({});
  nodemailer.createTransport = () => ({
    sendMail: async (message) => {
      sentEmails.push(message);
      return { messageId: 'test-message' };
    },
  });
  t.after(() => {
    User.exists = saved.userExists;
    User.create = saved.userCreate;
    User.findOne = saved.userFindOne;
    User.findById = saved.userFindById;
    Customer.create = saved.customerCreate;
    nodemailer.createTransport = saved.createTransport;
  });

  const server = app.listen(0);
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();
  const origin = `http://127.0.0.1:${address.port}`;

  const health = await fetch(`${origin}/api/health`);
  assert.equal(health.status, 503);
  assert.deepEqual(await health.json(), { status: 'unavailable', database: 'disconnected' });

  const protectedResponse = await fetch(`${origin}/api/tables`);
  assert.equal(protectedResponse.status, 401);
  assert.deepEqual(await protectedResponse.json(), { error: 'Authentication required' });

  const invalidMenuFilter = await fetch(`${origin}/api/menu?dietaryType=all`);
  assert.equal(invalidMenuFilter.status, 400);
  const protectedMenuManagement = await fetch(`${origin}/api/menu/manage`);
  assert.equal(protectedMenuManagement.status, 401);

  const userProfile = await fetch(`${origin}/api/users/me`);
  assert.equal(userProfile.status, 401);

  const registration = await fetch(`${origin}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: user.name, email: user.email, password: 'DineFlowTest2026!', role: 'administrator' }),
  });
  assert.equal(registration.status, 201);
  assert.equal(user.role, 'customer');
  assert.equal(user.status, 'pending');
  assert.equal(await verifyPassword('DineFlowTest2026!', user.passwordHash), true);
  assert.doesNotMatch(JSON.stringify(await registration.json()), /\d{6}/);

  const verificationCode = sentEmails[0].text.match(/account: (\d{6})/)[1];
  const verification = await fetch(`${origin}/api/auth/verify-otp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: user.email, code: verificationCode }),
  });
  assert.equal(verification.status, 200);
  assert.equal(user.status, 'active');
  const verifiedCookie = verification.headers.get('set-cookie').split(';')[0];

  const wrongPassword = await fetch(`${origin}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: 'incorrect-password', role: 'customer' }),
  });
  assert.equal(wrongPassword.status, 401);

  const wrongRole = await fetch(`${origin}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: 'DineFlowTest2026!', role: 'administrator' }),
  });
  assert.equal(wrongRole.status, 401);

  const login = await fetch(`${origin}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: 'DineFlowTest2026!', role: 'customer' }),
  });
  assert.equal(login.status, 200);
  assert.match(login.headers.get('set-cookie'), /HttpOnly/);
  const sessionCookie = login.headers.get('set-cookie').split(';')[0];

  user.role = 'manager';
  const invalidMenuItem = await fetch(`${origin}/api/menu`, {
    method: 'POST',
    headers: { cookie: sessionCookie, 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Incomplete item' }),
  });
  assert.equal(invalidMenuItem.status, 400);
  user.role = 'customer';

  const forbiddenTables = await fetch(`${origin}/api/tables`, { headers: { cookie: sessionCookie } });
  assert.equal(forbiddenTables.status, 403);
  const forbiddenMenuCreate = await fetch(`${origin}/api/menu`, {
    method: 'POST',
    headers: { cookie: sessionCookie, 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(forbiddenMenuCreate.status, 403);

  const resetRequest = await fetch(`${origin}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: user.email }),
  });
  assert.equal(resetRequest.status, 200);
  const resetCode = sentEmails[1].text.match(/password: (\d{6})/)[1];
  const reset = await fetch(`${origin}/api/auth/reset-password`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: user.email, code: resetCode, password: 'BrandNewPassword2026!' }),
  });
  assert.equal(reset.status, 200);
  assert.equal(await verifyPassword('BrandNewPassword2026!', user.passwordHash), true);

  const invalidatedSession = await fetch(`${origin}/api/auth/me`, { headers: { cookie: sessionCookie } });
  assert.equal(invalidatedSession.status, 401);

  const newLogin = await fetch(`${origin}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: 'BrandNewPassword2026!', role: 'customer' }),
  });
  assert.equal(newLogin.status, 200);
  const newCookie = newLogin.headers.get('set-cookie').split(';')[0];

  const rejectedOrigin = await fetch(`${origin}/api/auth/logout`, {
    method: 'POST',
    headers: { origin: 'https://untrusted.example' },
  });
  assert.equal(rejectedOrigin.status, 403);

  const logout = await fetch(`${origin}/api/auth/logout`, {
    method: 'POST',
    headers: { cookie: newCookie, origin: 'http://localhost:5173' },
  });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get('set-cookie'), /dineflow_session=;/);
});
