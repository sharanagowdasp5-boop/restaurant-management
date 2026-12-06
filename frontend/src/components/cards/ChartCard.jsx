import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export function ChartCard({ title, description, data, dataKey = 'value', color = '#480C0E' }) {
  return <section className="ui-chart-card">
    <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
    <div className="ui-chart-area">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid stroke="#E9DFD4" vertical={false} />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#6F5C53', fontSize: 11 }} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#6F5C53', fontSize: 10 }} />
          <Tooltip cursor={{ fill: '#F2E6C1' }} />
          <Bar dataKey={dataKey} fill={color} radius={[7, 7, 0, 0]} maxBarSize={38} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </section>;
}
