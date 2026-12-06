import { useNavigate } from 'react-router-dom';
import { BarChart3, ChefHat, CircleUserRound, CreditCard, ShieldCheck, UserRound } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../constants/roles';
import { roleHome } from '../../routes/roleRoutes';
import { Button } from '../../components/common/Button';
import { PublicLayout } from '../../layouts/PublicLayout';

const demoRoles = [
  { role: 'customer', icon: UserRound, description: 'Explore the menu, demo cart, reservations, rewards, and support.' },
  { role: 'manager', icon: BarChart3, description: 'Review restaurant operations, inventory, reservations, and reports.' },
  { role: 'waiter', icon: CircleUserRound, description: 'Preview table service, requests, guest care, and bill requests.' },
  { role: 'chef', icon: ChefHat, description: 'Explore sample kitchen stations, prep timers, and allergy notes.' },
  { role: 'cashier', icon: CreditCard, description: 'Try the POS and billing previews without processing payments.' },
  { role: 'administrator', icon: ShieldCheck, description: 'Review roles, permissions, audit events, and configuration.' },
];

export function DemoAccessPage() {
  const { demoMode, createDemoSession } = useAuth();
  const navigate = useNavigate();
  if (!demoMode) return <PublicLayout><main className="ui-public-page"><section className="ui-public-hero"><span className="eyebrow">DEVELOPMENT PREVIEW</span><h1>Demo access is <em>disabled.</em></h1><p>Set VITE_USE_MOCKS=true in development to enable local role previews.</p></section></main></PublicLayout>;

  const enterDemo = (role) => {
    createDemoSession(role);
    navigate(roleHome[role]);
  };
  return <PublicLayout><main className="ui-public-page">
    <section className="ui-public-hero ui-demo-intro"><span className="eyebrow">LOCAL FRONTEND PREVIEW · NO BACKEND WRITES</span><h1>Choose a way to <em>explore.</em></h1><p>Each role uses sample data in your browser session. Demo mode does not create accounts, send email, or process payment.</p></section>
    <motion.section className="ui-demo-role-grid" aria-label="Choose a DineFlow demo role" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: .045 } } }}>
      {demoRoles.map(({ role, icon: Icon, description }) => <motion.article className="ui-demo-role-card" key={role} variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } }}><span><Icon size={21} /></span><div><h2>{ROLE_LABELS[role]}</h2><p>{description}</p></div><Button type="button" size="small" onClick={() => enterDemo(role)}>Explore</Button></motion.article>)}
    </motion.section>
  </main></PublicLayout>;
}
