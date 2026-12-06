import { mockData } from '../constants/mockData.js';

let records = structuredClone(mockData);

function assertCollection(collection) {
  if (!Object.hasOwn(records, collection)) {
    throw new Error(`Unknown demo collection: ${collection}`);
  }
}

export function listMockRecords(collection) {
  assertCollection(collection);
  return structuredClone(records[collection]);
}

export function createMockRecord(collection, values) {
  assertCollection(collection);
  const record = { id: `${collection.slice(0, 3).toUpperCase()}-${crypto.randomUUID().slice(0, 8)}`, ...values };
  records = { ...records, [collection]: [record, ...records[collection]] };
  return structuredClone(record);
}

export function updateMockRecord(collection, id, updates) {
  assertCollection(collection);
  let updated;
  records = {
    ...records,
    [collection]: records[collection].map((record) => {
      if (record.id !== id) return record;
      updated = { ...record, ...updates };
      return updated;
    }),
  };
  if (!updated) throw new Error(`Demo record ${id} was not found in ${collection}.`);
  return structuredClone(updated);
}

export function deleteMockRecord(collection, id) {
  assertCollection(collection);
  const next = records[collection].filter((record) => record.id !== id);
  if (next.length === records[collection].length) throw new Error(`Demo record ${id} was not found in ${collection}.`);
  records = { ...records, [collection]: next };
}

export function resetMockRecords() {
  records = structuredClone(mockData);
}
