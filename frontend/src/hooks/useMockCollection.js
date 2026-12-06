import { useCallback, useEffect, useState } from 'react';
import { createMockRecord, deleteMockRecord, listMockRecords, updateMockRecord } from '../services/mockRepository';

export function useMockCollection(collection) {
  const [records, setRecords] = useState([]);
  const [error, setError] = useState('');

  const reload = useCallback(() => {
    try {
      setRecords(listMockRecords(collection));
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    }
  }, [collection]);

  useEffect(() => { reload(); }, [reload]);

  const create = useCallback((values) => {
    const record = createMockRecord(collection, values);
    reload();
    return record;
  }, [collection, reload]);

  const update = useCallback((id, changes) => {
    const record = updateMockRecord(collection, id, changes);
    reload();
    return record;
  }, [collection, reload]);

  const remove = useCallback((id) => {
    deleteMockRecord(collection, id);
    reload();
  }, [collection, reload]);

  return { records, error, reload, create, update, remove };
}
