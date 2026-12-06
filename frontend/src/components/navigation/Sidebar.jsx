import { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import { BarChart3, ChefHat, ClipboardCheck, LayoutDashboard, Receipt, Settings, ShieldCheck, Store, Users, UtensilsCrossed } from 'lucide-react';
import { getScreensForRole } from '../../constants/workspaceModules';
import { ROLE_LABELS, MANAGEMENT_ROLES } from '../../constants/roles';

const iconByGroup = {
  Operations: UtensilsCrossed,
  'Floor service': ClipboardCheck,
  Kitchen: ChefHat,
  Cashier: Receipt,
  Administration: Users,
  Insights: BarChart3,
};

export function Sidebar({ user, mobileOpen, collapsed, onNavigate, onDemo }) {
  const groupedLinks = useMemo(() => {
    const groups = new Map();
    getScreensForRole(user.role).forEach((screen) => {
      if (!groups.has(screen.group)) groups.set(screen.group, []);
      groups.get(screen.group).push({ to: `/workspace/${screen.path}`, label: screen.label });
    });
    return [...groups.entries()];
  }, [user.role]);
  const managementLinks = MANAGEMENT_ROLES.includes(user.role)
    ? [
      { to: '/workspace/staff', label: 'Staff' },
      { to: '/workspace/menu', label: 'Menu management' },
      { to: '/workspace/restaurant', label: 'Restaurant' },
      { to: '/workspace/tables', label: 'Tables' },
      { to: '/workspace/settings', label: 'Settings' },
      ...(user.role === 'administrator' ? [
        { to: '/workspace/owners', label: 'Owner applications' },
        { to: '/workspace/administrators', label: 'Admin accounts' },
      ] : []),
    ]
    : [];
  return <aside className={`ui-sidebar${mobileOpen ? ' open' : ''}${collapsed ? ' collapsed' : ''}`}>
    <div className="ui-sidebar-brand"><NavLink to="/workspace" onClick={onNavigate}><span className="brand-mark"><UtensilsCrossed size={18} /></span><span>Dine<span className="brand-light">Flow</span></span></NavLink><small>RESTAURANT OPERATIONS</small></div>
    <nav className="ui-sidebar-nav" aria-label="Workspace navigation">
      <span className="ui-sidebar-label">WORKSPACE</span>
      <NavLink to="/workspace" end title="Overview" onClick={onNavigate} className={({ isActive }) => `ui-sidebar-link${isActive ? ' active' : ''}`}><LayoutDashboard size={21} /><span>Overview</span></NavLink>
      {(user.role === 'administrator' || user.role === 'owner' || user.role === 'manager' || user.role === 'waiter' || user.role === 'cashier')
        && <NavLink to="/workspace/service" title="Floor service" onClick={onNavigate} className={({ isActive }) => `ui-sidebar-link${isActive ? ' active' : ''}`}><UtensilsCrossed size={21} /><span>Floor service</span></NavLink>}
      {(user.role === 'administrator' || user.role === 'owner' || user.role === 'manager' || user.role === 'chef')
        && <NavLink to="/workspace/kitchen" title="Kitchen display" onClick={onNavigate} className={({ isActive }) => `ui-sidebar-link${isActive ? ' active' : ''}`}><ChefHat size={21} /><span>Kitchen display</span></NavLink>}
      {groupedLinks.map(([group, links]) => {
        const Icon = iconByGroup[group] || ClipboardCheck;
        return <section className="ui-sidebar-group" key={group}><span className="ui-sidebar-group-title"><Icon size={18} /><span>{group}</span></span>
          {links.map((link) => <NavLink key={link.to} to={link.to} title={link.label} onClick={onNavigate} className={({ isActive }) => `ui-sidebar-link ui-sidebar-sublink${isActive ? ' active' : ''}`}><Icon size={19} /><span>{link.label}</span></NavLink>)}
        </section>;
      })}
      {managementLinks.length > 0 && <section className="ui-sidebar-group"><span className="ui-sidebar-group-title"><Store size={18} /><span>Restaurant</span></span>
        {managementLinks.map((link) => {
          const Icon = link.label === 'Settings' ? Settings : link.label.includes('application') || link.label.includes('account') ? ShieldCheck : Users;
          return <NavLink key={link.to} to={link.to} title={link.label} onClick={onNavigate} className={({ isActive }) => `ui-sidebar-link ui-sidebar-sublink${isActive ? ' active' : ''}`}><Icon size={19} /><span>{link.label}</span></NavLink>;
        })}
      </section>}
    </nav>
    <div className="ui-sidebar-account"><span className="ui-avatar">{user.name?.slice(0, 1).toUpperCase() || 'D'}</span><div><strong>{user.name || 'Demo user'}</strong><small>{ROLE_LABELS[user.role] || user.role}{user.isDemo ? ' · Demo' : ''}</small></div></div>
    {onDemo && <button className="ui-demo-switch" type="button" onClick={onDemo}>Switch demo role</button>}
  </aside>;
}
