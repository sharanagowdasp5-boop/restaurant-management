import { useMemo, useState } from 'react';
import { Activity, ArrowRight, Download, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useParams } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { DataTable } from '../../components/common/DataTable';
import { EmptyState, ErrorState } from '../../components/common/Feedback';
import { Input } from '../../components/forms/Controls';
import { Modal } from '../../components/modals/Modal';
import { ChartCard } from '../../components/cards/ChartCard';
import { StatCard } from '../../components/cards/StatCard';
import { useToast } from '../../components/Toast';
import { screenDefinitions } from '../../constants/workspaceModules';
import { useMockCollection } from '../../hooks/useMockCollection';

const reportsByDay = [
  { label: 'Mon', value: 38 }, { label: 'Tue', value: 46 }, { label: 'Wed', value: 41 },
  { label: 'Thu', value: 58 }, { label: 'Fri', value: 72 }, { label: 'Sat', value: 86 }, { label: 'Sun', value: 64 },
];

export function MockWorkspacePage({ moduleKey: providedKey }) {
  const { moduleKey: routeModuleKey } = useParams();
  const moduleKey = providedKey || routeModuleKey;
  const definition = screenDefinitions[moduleKey];
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeRecord, setActiveRecord] = useState(null);
  const { notify } = useToast();
  const collection = useMockCollection(definition?.collection || 'orders');
  const lowStock = collection.records.filter((record) => record.status === 'low stock').length;
  const pending = collection.records.filter((record) => ['new', 'requested', 'open', 'due', 'review required'].includes(record.status)).length;

  const statCards = useMemo(() => [
    { label: 'Records in view', value: collection.records.length, change: 'Sample data for this session', icon: Activity },
    { label: 'Needs attention', value: pending, change: 'Review items as needed', icon: ShieldCheck, tone: 'warm' },
    { label: 'Low stock', value: lowStock, change: 'Based on demo inventory', icon: RefreshCw, tone: 'soft' },
  ], [collection.records.length, lowStock, pending]);

  if (!definition) return <ErrorState title="This workspace screen is unavailable" description={`No module is registered for ${moduleKey || 'this route'}.`} />;
  if (collection.error) return <ErrorState description={collection.error} onRetry={collection.reload} />;

  const nextStatus = (status) => {
    const cycle = definition.cycle || [];
    if (!cycle.length) return status;
    const index = cycle.indexOf(status);
    return cycle[(index + 1 + cycle.length) % cycle.length];
  };
  const addRecord = (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    definition.fields.forEach((field) => {
      if (field.type === 'number' && values[field.key]) values[field.key] = Number(values[field.key]);
    });
    if (values.date && !values.time && moduleKey === 'customerReservations') values.time = '18:30';
    collection.create({ ...values, status: definition.cycle?.[0] || 'new' });
    setDialogOpen(false);
    notify('Sample record added to this demo session.');
  };
  const exportCsv = () => {
    const headers = definition.columns.map((column) => column.label);
    const values = collection.records.map((record) => definition.columns.map((column) => String(record[column.key] ?? '').replaceAll('"', '""')));
    const csv = [headers, ...values].map((row) => row.map((value) => `"${value}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${moduleKey}-demo.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    notify('Demo report downloaded as CSV.');
  };

  const actionFor = (record) => <div className="ui-row-action-group">
    <button className="ui-text-action" type="button" onClick={() => setActiveRecord(record)}>Details</button>
    {definition.cycle?.length > 0 && <button className="ui-text-action" type="button" onClick={() => {
      const status = nextStatus(record.status);
      collection.update(record.id, { status });
      notify(`${record.id}: status changed to ${status}.`);
    }}>Update</button>}
  </div>;

  return <motion.section className="ui-module-page" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
    <div className="ui-page-heading"><div><span className="eyebrow">{definition.demo ? 'DEMO MODE · NO TRANSACTIONS' : 'SINGLE RESTAURANT WORKSPACE'}</span><h1>{definition.title}</h1><p>{definition.description}</p></div>
      <div className="ui-heading-actions"><Button type="button" variant="subtle" onClick={collection.reload}><RefreshCw size={15} /> Refresh</Button>{moduleKey === 'reports' && <Button type="button" variant="subtle" onClick={exportCsv}><Download size={15} /> Export demo CSV</Button>}{definition.primaryAction && <Button type="button" onClick={() => setDialogOpen(true)}><Plus size={16} />{definition.primaryAction}</Button>}</div>
    </div>
    <div className="ui-stat-grid">{statCards.map((card) => <StatCard key={card.label} {...card} />)}</div>
    {moduleKey === 'reports' && <div className="ui-report-grid"><ChartCard title="Covers this week" description="Sample guest covers by day." data={reportsByDay} color="#480C0E" /><ChartCard title="Order activity" description="Sample orders by day." data={reportsByDay.map((entry) => ({ ...entry, value: Math.round(entry.value * 0.62) }))} color="#A5BCD3" /></div>}
    {definition.demo && <div className="ui-demo-payment-note"><strong>Frontend demo only</strong><span>Actions here update in-memory sample records. No card is charged, refund issued, or real transaction recorded.</span></div>}
    <section className="ui-panel ui-module-panel">
      <header className="ui-panel-heading"><div><h2>{moduleKey === 'reports' ? 'Recent order sample' : `${definition.title} records`}</h2><p>Search, filter, sort, and update sample records below.</p></div><span className="ui-panel-count">{collection.records.length} total</span></header>
      {collection.records.length ? <DataTable rows={collection.records} columns={definition.columns} rowActions={actionFor} /> : <EmptyState title="No demo records yet" description="Create a sample record to see it here." action={definition.primaryAction && <Button type="button" onClick={() => setDialogOpen(true)}><Plus size={15} />{definition.primaryAction}</Button>} />}
    </section>
    <Modal open={dialogOpen} onClose={() => setDialogOpen(false)} title={definition.primaryAction || `Add ${definition.title.toLowerCase()}`} description="This sample record stays in this browser session." footer={<><Button type="button" variant="subtle" onClick={() => setDialogOpen(false)}>Cancel</Button><Button form="ui-record-form" type="submit">Save demo record</Button></>}>
      <form className="ui-form-grid" id="ui-record-form" onSubmit={addRecord}>
        {definition.fields?.map((field) => <Input key={field.key} name={field.key} label={field.label} type={field.type || 'text'} required max={field.type === 'number' ? 100000 : undefined} min={field.type === 'number' ? 1 : undefined} step={field.type === 'number' ? 1 : undefined} />)}
      </form>
    </Modal>
    <Modal open={Boolean(activeRecord)} onClose={() => setActiveRecord(null)} title="Record details" description="Sample data only." footer={<Button type="button" variant="subtle" onClick={() => setActiveRecord(null)}>Close</Button>}>
      {activeRecord && <dl className="ui-record-details">{Object.entries(activeRecord).map(([key, value]) => <div key={key}><dt>{key.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)}</dt><dd>{String(value)}</dd></div>)}</dl>}
    </Modal>
    {moduleKey === 'reports' && <Link className="ui-text-action ui-bottom-action" to="/workspace"><span>Back to overview</span><ArrowRight size={15} /></Link>}
  </motion.section>;
}
