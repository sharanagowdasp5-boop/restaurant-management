import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import nodemailer from 'nodemailer';
import { OAuth2Client } from 'google-auth-library';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import {
  User, DiningTable, TableSession, Customer, Employee, Restaurant, FoodCategory, FoodItem, Reservation, AuditLog,
} from '../src/models.js';
import { MenuItem } from '../src/models/MenuItem.js';
import { Order } from '../src/models/Order.js';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import { authorize } from '../src/middleware/authorize.js';
import { requireTableSession } from '../src/middleware/table-session.js';
import { errorHandler } from '../src/middleware/error-handler.js';
import { validate } from '../src/middleware/validate.js';
import { AuthRefreshToken, AuthSession, InvitationToken, PasswordResetToken } from '../src/auth/models.js';

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-dineflow-tests';

test('password hashing stores a non-reversible hash and verifies credentials', async () => {
  const hash = await hashPassword('DineFlowTest2026!');
  assert.notEqual(hash, 'DineFlowTest2026!');
  assert.equal(await verifyPassword('DineFlowTest2026!', hash), true);
  assert.equal(await verifyPassword('incorrect-password', hash), false);
  assert.throws(() => hashPassword('a'.repeat(71) + 'é'), /72 UTF-8 bytes/);
});

test('user role defaults to customer and privileged roles are constrained', () => {
  const customer = new User({ name: 'A User', email: 'a@example.com', passwordHash: 'hash' });
  assert.equal(customer.role, 'customer');
  assert.equal(customer.status, 'pending');
  const owner = new User({ name: 'A User', email: 'a@example.com', passwordHash: 'hash', role: 'owner' });
  assert.equal(owner.validateSync(), undefined);
  const invalid = new User({ name: 'A User', email: 'a@example.com', passwordHash: 'hash', role: 'superadmin' });
  assert.ok(invalid.validateSync().errors.role);
});

test('table model rejects invalid capacity and enforces known status values', () => {
  const invalidCapacity = new DiningTable({ label: 'T-1', capacity: 0 });
  assert.ok(invalidCapacity.validateSync().errors.capacity);
  const invalidStatus = new DiningTable({ label: 'T-1', capacity: 4, status: 'closed' });
  assert.ok(invalidStatus.validateSync().errors.status);
});

test('table QR identities are unique and table sessions store only secret hashes', () => {
  const firstTable = new DiningTable({ label: 'T-1', capacity: 4 });
  const secondTable = new DiningTable({ label: 'T-2', capacity: 4 });
  assert.ok(firstTable.qrCodeId);
  assert.notEqual(firstTable.qrCodeId, secondTable.qrCodeId);
  assert.equal(TableSession.schema.path('tokenHash').options.select, false);
  assert.ok(new Order({ items: [], total: 0 }).validateSync().errors.items);
});

test('table ordering accepts only an active session bearer token, not a table identifier', async () => {
  const originalFindOne = TableSession.findOne;
  const session = { id: 'active-session' };
  let query;
  TableSession.findOne = (filter) => {
    query = filter;
    return { select: async () => session };
  };
  try {
    let missingTokenError;
    await requireTableSession({ get: () => undefined }, {}, (error) => { missingTokenError = error; });
    assert.equal(missingTokenError.statusCode, 401);
    assert.equal(query, undefined);

    const token = randomBytes(32).toString('base64url');
    let nextCalled = false;
    const request = { get: (name) => name === 'x-table-session' ? token : undefined };
    await requireTableSession(request, {}, (error) => {
      assert.equal(error, undefined);
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
    assert.equal(request.tableSession, session);
    assert.equal(query.tokenHash, createHash('sha256').update(token).digest('hex'));
    assert.equal(query.status, 'active');
    assert.ok(query.expiresAt.$gt instanceof Date);
  } finally {
    TableSession.findOne = originalFindOne;
  }
});

test('MongoDB models include hashed action tokens and separate operational collections', () => {
  const models = [User, Customer, Employee, Restaurant, DiningTable, TableSession, FoodCategory, FoodItem, Reservation, AuditLog];
  assert.equal(new Set(models.map((entry) => entry.collection.name)).size, 10);
  assert.equal(MenuItem, FoodItem);
  assert.equal(User.schema.path('email').options.unique, true);
  assert.equal(Employee.schema.path('user').options.unique, true);
  assert.equal(TableSession.schema.path('table').options.ref, 'DiningTable');
  assert.equal(PasswordResetToken.schema.path('tokenHash').options.select, false);
  assert.equal(InvitationToken.schema.path('tokenHash').options.select, false);
});

test('role authorization denies missing and disallowed roles', () => {
  for (const user of [undefined, { role: 'waiter' }]) {
    let received;
    authorize('administrator')({ authUser: user }, {}, (error) => { received = error; });
    assert.equal(received.statusCode, 403);
  }
  let nextCalled = false;
  authorize('administrator')({ authUser: { role: 'administrator' } }, {}, (error) => {
    assert.equal(error, undefined);
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test('request validation accepts bodyless GET requests as empty objects', () => {
  const request = { params: {}, query: {} };
  let receivedError;
  validate(z.object({
    body: z.object({}),
    params: z.object({}),
    query: z.object({}),
  }))(request, {}, (error) => { receivedError = error; });

  assert.equal(receivedError, undefined);
  assert.deepEqual(request.validated, { body: {}, params: {}, query: {} });
});

const asString = (value) => String(value?._id || value);
const getPath = (value, path) => path.split('.').reduce((result, part) => result?.[part], value);
const matches = (record, filter) => Object.entries(filter).every(([path, expected]) => {
  const actual = getPath(record, path);
  if (expected && typeof expected === 'object' && !(expected instanceof Date)) {
    return Object.entries(expected).every(([operator, value]) => {
      if (operator === '$gt') return actual != null && new Date(actual) > new Date(value);
      if (operator === '$lt') return actual != null && new Date(actual) < new Date(value);
      if (operator === '$gte') return actual != null && new Date(actual) >= new Date(value);
      if (operator === '$in') return value.some((entry) => asString(entry) === asString(actual));
      return false;
    });
  }
  if (expected === null) return actual == null;
  return asString(actual) === asString(expected);
});

function applyUpdate(record, update) {
  for (const [path, value] of Object.entries(update.$set || {})) {
    const parts = path.split('.');
    const last = parts.pop();
    const parent = parts.reduce((result, part) => (result[part] ||= {}), record);
    parent[last] = value;
  }
  for (const path of Object.keys(update.$unset || {})) {
    const parts = path.split('.');
    const last = parts.pop();
    const parent = parts.reduce((result, part) => result?.[part], record);
    if (parent) delete parent[last];
  }
  return record;
}

function query(value) {
  return {
    select() { return this; },
    sort() { return this; },
    lean() { return this; },
    populate() { return this; },
    then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
  };
}

function tokenModelMock(Model, records, nextId) {
  Model.create = async (details) => {
    const id = String(nextId());
    const record = { _id: id, id, ...details, usedAt: null };
    records.set(record.tokenHash, record);
    return record;
  };
  Model.updateMany = async (filter, update) => {
    for (const record of records.values()) {
      if (matches(record, filter)) applyUpdate(record, update);
    }
    return { acknowledged: true };
  };
  Model.findOneAndUpdate = async (filter, update) => {
    const record = [...records.values()].find((entry) => matches(entry, filter));
    return record ? applyUpdate(record, update) : null;
  };
  Model.deleteMany = async (filter) => {
    for (const [hash, record] of records) {
      if (matches(record, filter)) records.delete(hash);
    }
    return { acknowledged: true };
  };
}

function actionTokenFromEmail(message) {
  const line = message.text.split('\n').find((entry) => entry.startsWith('Continue securely here: '));
  assert.ok(line, 'email should contain a secure action link');
  const url = new URL(line.slice('Continue securely here: '.length));
  const token = new URLSearchParams(url.hash.slice(1)).get('token');
  assert.match(token || '', /^[A-Za-z0-9_-]{43}$/);
  return token;
}

test('MongoDB authentication supports direct registration, password links, role protection, and Google sign-in', async (t) => {
  const environmentKeys = [
    'MONGODB_URI', 'JWT_SECRET', 'NODE_ENV', 'GOOGLE_CLIENT_ID', 'SMTP_HOST', 'SMTP_USER',
    'SMTP_PASSWORD', 'CLIENT_ORIGIN',
  ];
  const previousEnvironment = Object.fromEntries(environmentKeys.map((key) => [key, process.env[key]]));
  Object.assign(process.env, {
    MONGODB_URI: 'mongodb://127.0.0.1:27017/dineflow-test',
    JWT_SECRET: 'test-secret-that-is-long-enough-for-dineflow-tests',
    NODE_ENV: 'test',
    GOOGLE_CLIENT_ID: 'test-google-client-id',
    SMTP_HOST: 'smtp.test',
    SMTP_USER: 'test-user',
    SMTP_PASSWORD: 'test-password',
    CLIENT_ORIGIN: 'http://localhost:5173,http://127.0.0.1:5173,http://10.31.2.46:5173',
  });

  const originalGoogleVerifier = OAuth2Client.prototype.verifyIdToken;
  const originalCreateTransport = nodemailer.createTransport;
  const sentEmails = [];
  const googlePayloads = new Map();
  OAuth2Client.prototype.verifyIdToken = async ({ idToken }) => {
    const payload = googlePayloads.get(idToken);
    if (!payload) throw new Error('Unrecognized test credential');
    return { getPayload: () => payload };
  };
  nodemailer.createTransport = () => ({
    sendMail: async (message) => {
      sentEmails.push(message);
      return { messageId: 'test-message' };
    },
  });

  const mongoUsers = new Map();
  const mongoEmployees = new Map();
  const sessions = new Map();
  const refreshTokens = new Map();
  const resetTokens = new Map();
  const invitationTokens = new Map();
  let nextRecordId = 1;
  let nextEmployeeId = 1;
  const nextId = () => String(nextRecordId++);
  const saved = {
    user: Object.fromEntries(['create', 'findOne', 'findById', 'find', 'findOneAndUpdate', 'updateOne', 'exists', 'deleteOne'].map((key) => [key, User[key]])),
    customer: Object.fromEntries(['create', 'deleteOne'].map((key) => [key, Customer[key]])),
    employee: Object.fromEntries(['create', 'find', 'findById', 'exists', 'deleteOne'].map((key) => [key, Employee[key]])),
    auditCreate: AuditLog.create,
    session: Object.fromEntries(['create', 'findOne', 'findOneAndUpdate', 'updateOne', 'updateMany', 'deleteMany'].map((key) => [key, AuthSession[key]])),
    refresh: Object.fromEntries(['create', 'findOne', 'findOneAndUpdate', 'deleteMany'].map((key) => [key, AuthRefreshToken[key]])),
    reset: Object.fromEntries(['create', 'updateMany', 'findOneAndUpdate', 'deleteMany'].map((key) => [key, PasswordResetToken[key]])),
    invitation: Object.fromEntries(['create', 'updateMany', 'findOneAndUpdate', 'deleteMany'].map((key) => [key, InvitationToken[key]])),
  };

  User.create = async (details) => {
    if ([...mongoUsers.values()].some((user) => user.email === details.email
      || (details.phone && user.phone === details.phone))) {
      const error = new Error('Duplicate user identity');
      error.code = 11000;
      throw error;
    }
    const id = String(nextRecordId++).padStart(24, '0');
    const user = { _id: new mongoose.Types.ObjectId(id), id, ...details, save: async () => user };
    mongoUsers.set(id, user);
    return user;
  };
  User.findOne = (filter) => query([...mongoUsers.values()].find((user) => matches(user, filter)) || null);
  User.findById = async (id) => mongoUsers.get(asString(id)) || null;
  User.find = (filter) => query([...mongoUsers.values()].filter((user) => matches(user, filter)));
  User.findOneAndUpdate = async (filter, update) => {
    const user = [...mongoUsers.values()].find((entry) => matches(entry, filter));
    return user ? applyUpdate(user, update) : null;
  };
  User.updateOne = async (filter, update) => {
    const user = [...mongoUsers.values()].find((entry) => matches(entry, filter));
    if (user) applyUpdate(user, update);
    return { modifiedCount: user ? 1 : 0 };
  };
  User.exists = async (filter) => [...mongoUsers.values()].some((user) => matches(user, filter));
  User.deleteOne = async ({ _id }) => {
    mongoUsers.delete(asString(_id));
    return { deletedCount: 1 };
  };
  Customer.create = async () => ({});
  Customer.deleteOne = async () => ({ deletedCount: 1 });
  Employee.exists = async () => false;
  Employee.find = () => query([...mongoEmployees.values()]);
  Employee.create = async (details) => {
    const id = String(nextEmployeeId++).padStart(24, '0');
    const employee = {
      id,
      employeeNumber: details.employeeNumber,
      jobTitle: details.jobTitle,
      hiredAt: null,
      user: mongoUsers.get(asString(details.user)),
      toObject() { return { id: this.id, employeeNumber: this.employeeNumber, jobTitle: this.jobTitle, hiredAt: this.hiredAt }; },
    };
    mongoEmployees.set(id, employee);
    return employee;
  };
  Employee.findById = (id) => ({
    populate: async () => mongoEmployees.get(String(id)) || null,
  });
  Employee.deleteOne = async ({ user }) => {
    for (const [id, employee] of mongoEmployees) {
      if (employee.user.id === asString(user)) mongoEmployees.delete(id);
    }
    return { deletedCount: 1 };
  };
  AuditLog.create = async () => ({});

  AuthSession.create = async (details) => {
    const id = nextId();
    const session = { _id: id, id, ...details, revokedAt: null };
    sessions.set(session.sessionId, session);
    return session;
  };
  AuthSession.findOne = async (filter) => [...sessions.values()].find((entry) => matches(entry, filter)) || null;
  AuthSession.findOneAndUpdate = async (filter, update) => {
    const session = [...sessions.values()].find((entry) => matches(entry, filter));
    return session ? applyUpdate(session, update) : null;
  };
  AuthSession.updateOne = async (filter, update) => {
    const session = [...sessions.values()].find((entry) => matches(entry, filter));
    if (session) applyUpdate(session, update);
    return { modifiedCount: session ? 1 : 0 };
  };
  AuthSession.updateMany = async (filter, update) => {
    for (const session of sessions.values()) {
      if (matches(session, filter)) applyUpdate(session, update);
    }
    return { acknowledged: true };
  };
  AuthSession.deleteMany = async (filter) => {
    for (const [id, session] of sessions) {
      if (matches(session, filter)) sessions.delete(id);
    }
    return { acknowledged: true };
  };
  AuthRefreshToken.create = async (details) => {
    const id = nextId();
    const record = { _id: id, id, ...details, usedAt: null };
    refreshTokens.set(record.tokenHash, record);
    return record;
  };
  AuthRefreshToken.findOne = async (filter) => [...refreshTokens.values()].find((entry) => matches(entry, filter)) || null;
  AuthRefreshToken.findOneAndUpdate = async (filter, update) => {
    const record = [...refreshTokens.values()].find((entry) => matches(entry, filter));
    return record ? applyUpdate(record, update) : null;
  };
  AuthRefreshToken.deleteMany = async (filter) => {
    for (const [hash, record] of refreshTokens) {
      if (matches(record, filter)) refreshTokens.delete(hash);
    }
    return { acknowledged: true };
  };
  tokenModelMock(PasswordResetToken, resetTokens, nextId);
  tokenModelMock(InvitationToken, invitationTokens, nextId);

  t.after(() => {
    for (const [key, value] of Object.entries(saved.user)) User[key] = value;
    for (const [key, value] of Object.entries(saved.customer)) Customer[key] = value;
    for (const [key, value] of Object.entries(saved.employee)) Employee[key] = value;
    AuditLog.create = saved.auditCreate;
    for (const [key, value] of Object.entries(saved.session)) AuthSession[key] = value;
    for (const [key, value] of Object.entries(saved.refresh)) AuthRefreshToken[key] = value;
    for (const [key, value] of Object.entries(saved.reset)) PasswordResetToken[key] = value;
    for (const [key, value] of Object.entries(saved.invitation)) InvitationToken[key] = value;
    nodemailer.createTransport = originalCreateTransport;
    OAuth2Client.prototype.verifyIdToken = originalGoogleVerifier;
    for (const [key, value] of Object.entries(previousEnvironment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const { createAuthIdentity } = await import('../src/auth/identity-store.js');
  const { app } = await import('../src/app.js');
  const server = app.listen(0);
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  await new Promise((resolve) => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const readCookies = (response) => {
    const cookies = response.headers.getSetCookie?.() || [response.headers.get('set-cookie')].filter(Boolean);
    return cookies.map((cookie) => cookie.split(';')[0]).join('; ');
  };
  const send = (path, body, cookie, method = 'POST') => fetch(`${origin}${path}`, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(cookie ? { cookie } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  const root = await fetch(origin);
  assert.equal(root.status, 200);
  assert.deepEqual(await root.json(), {
    success: true,
    message: 'Restaurant Backend Running',
    database: 'Check /api/health',
  });

  const health = await fetch(`${origin}/api/health`, { headers: { origin: 'http://127.0.0.1:5173' } });
  assert.equal(health.status, 503);
  assert.equal(health.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5173');
  assert.deepEqual(await health.json(), {
    success: false,
    message: 'Database connection unavailable',
    database: 'disconnected',
  });
  const allowedOrigin = 'http://localhost:5175';
  const preflight = await fetch(`${origin}/api/auth/login`, {
    method: 'OPTIONS',
    headers: {
      origin: allowedOrigin,
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'content-type',
    },
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), allowedOrigin);
  assert.equal(preflight.headers.get('access-control-allow-credentials'), 'true');
  assert.match(preflight.headers.get('access-control-allow-methods'), /\bOPTIONS\b/);

  const allowedInvalidRegistration = await fetch(`${origin}/api/auth/register`, {
    method: 'POST',
    headers: { origin: allowedOrigin, 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(allowedInvalidRegistration.status, 400);
  assert.equal(allowedInvalidRegistration.headers.get('access-control-allow-origin'), allowedOrigin);
  const deniedOrigin = await fetch(`${origin}/api/auth/register`, {
    method: 'POST',
    headers: { origin: 'https://untrusted.example', 'content-type': 'application/json' },
    body: '{}',
  });
  assert.equal(deniedOrigin.status, 403);
  assert.equal((await fetch(`${origin}/api/tables`)).status, 401);
  assert.equal((await fetch(`${origin}/api/menu/manage`)).status, 401);
  assert.equal((await fetch(`${origin}/api/dining/menu`)).status, 401);

  assert.equal((await send('/api/auth/register', {})).status, 400);
  assert.equal((await send('/api/auth/register', {
    name: 'Test Customer', email: 'invalid-email', phone: '+14155550111',
    password: 'DineFlowTest2026!', termsAccepted: true,
  })).status, 400);
  assert.equal((await send('/api/auth/register', {
    name: 'Test Customer', email: 'missing-terms@example.com', phone: '+14155550111',
    password: 'DineFlowTest2026!', termsAccepted: false,
  })).status, 400);
  assert.equal((await send('/api/auth/register', {
    name: 'Test Customer', email: 'weak-password@example.com', phone: '+14155550111',
    password: 'weak', termsAccepted: true,
  })).status, 400);
  assert.equal((await send('/api/auth/register', {
    name: 'Test Customer', email: 'role-escalation@example.com', phone: '+14155550111',
    password: 'DineFlowTest2026!', termsAccepted: true, role: 'administrator',
  })).status, 400);
  assert.equal((await send('/api/auth/register-owner', {
    name: 'Restaurant Owner', email: 'role-escalation@example.com', phone: '+14155550111',
    password: 'DineFlowTest2026!', restaurantName: 'Sage Table',
    termsAccepted: true, role: 'administrator',
  })).status, 400);

  const registration = await send('/api/auth/register', {
    name: 'Test Customer',
    email: 'customer@example.com',
    phone: '+14155550111',
    password: 'DineFlowTest2026!',
    termsAccepted: true,
  });
  assert.equal(registration.status, 201);
  assert.equal(sentEmails.length, 0, 'direct customer registration does not require email delivery');
  const customer = [...mongoUsers.values()].find((user) => user.email === 'customer@example.com');
  assert.equal(customer.role, 'customer');
  assert.equal(customer.status, 'active');
  assert.ok(customer.termsAcceptedAt instanceof Date);
  assert.notEqual(customer.passwordHash, 'DineFlowTest2026!');
  assert.equal(await verifyPassword('DineFlowTest2026!', customer.passwordHash), true);
  assert.equal((await send('/api/auth/register', {
    name: 'Duplicate Email', email: 'customer@example.com', phone: '+14155550112',
    password: 'DineFlowTest2026!', termsAccepted: true,
  })).status, 409);
  assert.equal((await send('/api/auth/register', {
    name: 'Duplicate Mobile', email: 'different@example.com', phone: '+14155550111',
    password: 'DineFlowTest2026!', termsAccepted: true,
  })).status, 409);

  const wrongPassword = await send('/api/auth/login', { identifier: customer.email, password: 'incorrect-password' });
  assert.equal(wrongPassword.status, 401);
  const login = await send('/api/auth/login', { identifier: customer.email, password: 'DineFlowTest2026!', rememberMe: true });
  assert.equal(login.status, 200);
  assert.match(login.headers.get('set-cookie'), /HttpOnly/);
  let customerCookie = readCookies(login);
  const refreshed = await send('/api/auth/refresh', undefined, customerCookie);
  assert.equal(refreshed.status, 200);
  customerCookie = readCookies(refreshed);
  const byMobile = await send('/api/auth/login', { identifier: customer.phone, password: 'DineFlowTest2026!' });
  assert.equal(byMobile.status, 200);
  const customerMobileCookie = readCookies(byMobile);
  assert.equal((await (await send('/api/auth/me', undefined, customerCookie, 'GET')).json()).user.role, 'customer');
  assert.equal((await fetch(`${origin}/api/tables`, { headers: { cookie: customerCookie } })).status, 403);
  assert.equal((await send('/api/orders', { items: [] }, customerCookie)).status, 403);
  assert.equal((await fetch(`${origin}/api/dining/menu`, { headers: { cookie: customerCookie } })).status, 401);

  const resetRequest = await send('/api/auth/forgot-password', { email: customer.email });
  assert.equal(resetRequest.status, 200);
  assert.match((await resetRequest.json()).message, /reset link has been sent/);
  const resetMail = sentEmails.find((message) => message.subject === 'Reset your DineFlow password');
  assert.ok(resetMail);
  const resetToken = actionTokenFromEmail(resetMail);
  const storedResetRecord = [...resetTokens.values()].find((record) => record.user.toString() === customer.id);
  assert.ok(storedResetRecord);
  assert.notEqual(storedResetRecord.tokenHash, resetToken);
  const reset = await send('/api/auth/reset-password', { token: resetToken, password: 'BrandNewPassword2026!' });
  assert.equal(reset.status, 200);
  assert.equal(await verifyPassword('BrandNewPassword2026!', customer.passwordHash), true);
  assert.equal((await send('/api/auth/reset-password', { token: resetToken, password: 'AnotherPassword2026!' })).status, 400);
  assert.equal((await send('/api/auth/me', undefined, customerCookie, 'GET')).status, 401);
  assert.equal((await send('/api/auth/me', undefined, customerMobileCookie, 'GET')).status, 401);
  const expiredToken = randomBytes(32).toString('base64url');
  const expiredHash = createHash('sha256').update(expiredToken).digest('hex');
  resetTokens.set(expiredHash, {
    _id: nextId(), user: customer._id, tokenHash: expiredHash,
    expiresAt: new Date(Date.now() - 1000), usedAt: null,
  });
  assert.equal((await send('/api/auth/reset-password', { token: expiredToken, password: 'AnotherPassword2026!' })).status, 400);

  const newLogin = await send('/api/auth/login', { phone: customer.phone, password: 'BrandNewPassword2026!' });
  assert.equal(newLogin.status, 200);
  customerCookie = readCookies(newLogin);
  const logout = await send('/api/auth/logout', undefined, customerCookie);
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get('set-cookie'), /dineflow_session=;/);
  assert.equal((await send('/api/auth/me', undefined, customerCookie, 'GET')).status, 401);

  const ownerRegistration = await send('/api/auth/register-owner', {
    name: 'Restaurant Owner', email: 'owner@example.com', phone: '+14155550123',
    password: 'OwnerPassword2026!', restaurantName: 'Sage Table',
    businessAddress: '123 Green Street', termsAccepted: true,
  });
  assert.equal(ownerRegistration.status, 201);
  const owner = [...mongoUsers.values()].find((user) => user.email === 'owner@example.com');
  assert.equal(owner.status, 'pending');
  assert.equal((await send('/api/auth/login', { email: owner.email, password: 'OwnerPassword2026!' })).status, 403);

  const adminPassword = 'AdminPassword2026!';
  await createAuthIdentity({
    name: 'Test Administrator',
    email: 'admin@example.com',
    role: 'administrator',
    status: 'active',
    passwordHash: await hashPassword(adminPassword),
  });
  const administratorLogin = await send('/api/auth/login', { email: 'admin@example.com', password: adminPassword });
  assert.equal(administratorLogin.status, 200);
  const administratorCookie = readCookies(administratorLogin);
  const applications = await send('/api/auth/owner-applications', undefined, administratorCookie, 'GET');
  assert.equal(applications.status, 200);
  assert.equal((await applications.json()).applications[0].restaurantName, 'Sage Table');
  const approval = await fetch(`${origin}/api/auth/owner-applications/${owner.id}/approve`, {
    method: 'PATCH', headers: { cookie: administratorCookie, 'content-type': 'application/json' },
  });
  assert.equal(approval.status, 200);
  const ownerLogin = await send('/api/auth/login', { identifier: owner.phone, password: 'OwnerPassword2026!' });
  assert.equal(ownerLogin.status, 200);
  const ownerCookie = readCookies(ownerLogin);
  assert.equal((await send('/api/auth/admin-accounts', { name: 'Not Allowed', email: 'nope@example.com' }, ownerCookie)).status, 403);

  const staffInvite = await send('/api/employees', {
    name: 'Invited Waiter', email: 'invited-waiter@example.com', role: 'waiter',
    employeeNumber: 'DF-INVITE-01',
  }, administratorCookie);
  assert.equal(staffInvite.status, 201);
  const invitedEmployee = (await staffInvite.json()).employee;
  const inviteToken = actionTokenFromEmail(sentEmails.find((message) => message.to === 'invited-waiter@example.com'));
  const acceptStaffInvite = await send('/api/auth/accept-invite', {
    token: inviteToken, password: 'WaiterPassword2026!',
  });
  assert.equal(acceptStaffInvite.status, 200);
  assert.equal((await send('/api/auth/login', {
    email: 'invited-waiter@example.com', password: 'WaiterPassword2026!',
  })).status, 403);
  const staffApproval = await fetch(`${origin}/api/employees/${invitedEmployee.id}/approve`, {
    method: 'PATCH', headers: { cookie: administratorCookie, 'content-type': 'application/json' },
  });
  assert.equal(staffApproval.status, 200);
  const invitedStaffLogin = await send('/api/auth/login', {
    email: 'invited-waiter@example.com', password: 'WaiterPassword2026!',
  });
  assert.equal(invitedStaffLogin.status, 200);
  assert.equal((await invitedStaffLogin.json()).user.role, 'waiter');

  const adminInvite = await send('/api/auth/admin-accounts', {
    name: 'Additional Admin', email: 'additional-admin@example.com',
  }, administratorCookie);
  assert.equal(adminInvite.status, 201);
  const adminInviteToken = actionTokenFromEmail(sentEmails.find((message) => message.to === 'additional-admin@example.com'));
  assert.equal((await send('/api/auth/accept-invite', {
    token: adminInviteToken, password: 'InvitedAdmin2026!',
  })).status, 200);
  const invitedAdmin = await send('/api/auth/login', {
    email: 'additional-admin@example.com', password: 'InvitedAdmin2026!',
  });
  assert.equal(invitedAdmin.status, 200);
  assert.equal((await invitedAdmin.json()).user.role, 'administrator');

  googlePayloads.set('google-new-credential-1234567890', {
    sub: 'google-subject-new', email: 'google-new@example.com',
    email_verified: true, name: 'Google Customer',
  });
  assert.equal((await send('/api/auth/google', { credential: 'google-new-credential-1234567890' })).status, 400);
  const googleLogin = await send('/api/auth/google', {
    credential: 'google-new-credential-1234567890',
    termsAccepted: true,
  });
  assert.equal(googleLogin.status, 200);
  assert.equal((await googleLogin.json()).user.role, 'customer');
  const googleUser = [...mongoUsers.values()].find((user) => user.email === 'google-new@example.com');
  assert.equal(googleUser.status, 'active');
  assert.ok(googleUser.termsAcceptedAt instanceof Date);

});

test('missing email provider configuration returns a clear service-unavailable response', async () => {
  const keys = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASSWORD'];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];

  try {
    const { assertEmailDeliveryConfigured } = await import('../src/services/email.js');
    assert.throws(assertEmailDeliveryConfigured, (error) => {
      const response = {
        status(statusCode) { this.statusCode = statusCode; return this; },
        json(body) { this.body = body; return this; },
      };
      errorHandler(error, { log: { error() {} } }, response);
      assert.equal(response.statusCode, 503);
      assert.match(response.body.error, /Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD/);
      assert.doesNotMatch(response.body.error, /test-password/);
      return true;
    });
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
