import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { createMockRecord, deleteMockRecord, listMockRecords, resetMockRecords, updateMockRecord } from '../src/services/mockRepository.js';

afterEach(() => resetMockRecords());

test('mock collections return copies and keep page edits isolated from the seed data', () => {
  const firstRead = listMockRecords('reservations');
  firstRead[0].guest = 'Changed locally';
  assert.notEqual(listMockRecords('reservations')[0].guest, 'Changed locally');
});

test('mock records support create, update, and delete within a demo session', () => {
  const created = createMockRecord('reservations', { id: 'RES-TEST', guest: 'Demo Guest', status: 'requested' });
  assert.equal(listMockRecords('reservations')[0].guest, 'Demo Guest');
  assert.equal(updateMockRecord('reservations', created.id, { status: 'confirmed' }).status, 'confirmed');
  deleteMockRecord('reservations', created.id);
  assert.equal(listMockRecords('reservations').some((record) => record.id === created.id), false);
});

test('mock repository reports unknown collections and missing records', () => {
  assert.throws(() => listMockRecords('unknown'), /Unknown demo collection/);
  assert.throws(() => updateMockRecord('reservations', 'missing', { status: 'confirmed' }), /was not found/);
  assert.throws(() => deleteMockRecord('reservations', 'missing'), /was not found/);
});
