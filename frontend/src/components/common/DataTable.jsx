import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { EmptyState } from './Feedback';
import { StatusBadge } from '../cards/StatusBadge';

export function SearchBar({ value, onChange, placeholder = 'Search records' }) {
  return <label className="ui-search"><Search size={16} /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder} /></label>;
}

export function FilterPanel({ value, options, onChange, label = 'Filter by status' }) {
  return <label className="ui-filter"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}><option value="">All</option>{options.map((option) => <option value={option} key={option}>{option}</option>)}</select></label>;
}

export function DataTable({ rows, columns, pageSize = 6, searchable = true, statusFilter = true, rowActions }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [sort, setSort] = useState({ key: '', direction: 1 });
  const [page, setPage] = useState(0);
  const statuses = useMemo(() => [...new Set(rows.map((row) => row.status).filter(Boolean))], [rows]);
  const filtered = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();
    const matched = rows.filter((row) => (!filter || row.status === filter)
      && (!searchTerm || Object.values(row).some((value) => String(value ?? '').toLowerCase().includes(searchTerm))));
    if (!sort.key) return matched;
    return [...matched].sort((left, right) => {
      const a = String(left[sort.key] ?? '').toLowerCase();
      const b = String(right[sort.key] ?? '').toLowerCase();
      return a.localeCompare(b, undefined, { numeric: true }) * sort.direction;
    });
  }, [filter, query, rows, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const visibleRows = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const toggleSort = (key) => {
    setSort((current) => ({ key, direction: current.key === key ? current.direction * -1 : 1 }));
    setPage(0);
  };

  return <section className="ui-table-wrap">
    <div className="ui-table-tools">
      {searchable && <SearchBar value={query} onChange={(value) => { setQuery(value); setPage(0); }} />}
      {statusFilter && statuses.length > 1 && <FilterPanel value={filter} options={statuses} onChange={(value) => { setFilter(value); setPage(0); }} />}
      <span className="ui-table-count">{filtered.length} {filtered.length === 1 ? 'record' : 'records'}</span>
    </div>
    {visibleRows.length ? <div className="ui-table-scroll"><table className="ui-data-table">
      <thead><tr>{columns.map((column) => <th key={column.key} aria-sort={sort.key === column.key ? (sort.direction > 0 ? 'ascending' : 'descending') : undefined}>
        {column.sortable === false ? column.label : <button type="button" onClick={() => toggleSort(column.key)}>{column.label}{sort.key === column.key ? (sort.direction > 0 ? ' ↑' : ' ↓') : ''}</button>}
      </th>)}{rowActions && <th><span className="sr-only">Actions</span></th>}</tr></thead>
      <tbody>{visibleRows.map((row, index) => <tr key={row.id || row._id || `${safePage}-${index}`}>
        {columns.map((column) => <td key={column.key}>{column.render ? column.render(row[column.key], row) : column.key === 'status' ? <StatusBadge value={row[column.key]} /> : row[column.key] ?? '—'}</td>)}
        {rowActions && <td className="ui-table-actions">{rowActions(row)}</td>}
      </tr>)}</tbody>
    </table></div> : <EmptyState title="No matching records" description="Try a different search or clear the current filter." />}
    <footer className="ui-table-pagination"><span>Page {safePage + 1} of {pageCount}</span><div>
      <button type="button" aria-label="Previous page" disabled={safePage === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}><ChevronLeft size={17} /></button>
      <button type="button" aria-label="Next page" disabled={safePage >= pageCount - 1} onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}><ChevronRight size={17} /></button>
    </div></footer>
  </section>;
}
