export function StatCard({ label, value, change, icon: Icon, tone = 'green' }) {
  return <article className={`ui-stat-card ui-stat-${tone}`}>
    <span className="ui-stat-icon">{Icon && <Icon size={18} />}</span>
    <span className="ui-stat-label">{label}</span>
    <strong>{value}</strong>
    {change && <small>{change}</small>}
  </article>;
}
