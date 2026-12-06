export function StatusBadge({ value }) {
  const normalized = String(value || 'unknown').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return <span className={`ui-status ui-status-${normalized}`}>{value || 'Unknown'}</span>;
}
