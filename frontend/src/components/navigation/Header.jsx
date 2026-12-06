import { Menu, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react';
import { Breadcrumbs } from './Breadcrumbs';
import { NotificationPanel } from './NotificationPanel';

export function Header({ onMenuClick, mobileOpen, sidebarCollapsed, onSidebarToggle, searchLabel = 'Search this workspace' }) {
  return <header className="ui-header">
    <button className="ui-icon-button ui-sidebar-toggle" type="button" aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={onSidebarToggle}>{sidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}</button>
    <button className="ui-icon-button ui-mobile-menu" type="button" aria-label={mobileOpen ? 'Close navigation' : 'Open navigation'} onClick={onMenuClick}>{mobileOpen ? <PanelLeftClose size={19} /> : <Menu size={19} />}</button>
    <div className="ui-header-left"><Breadcrumbs /><span className="ui-header-greeting">A thoughtful service, one table at a time.</span></div>
    <label className="ui-header-search"><Search size={16} /><input placeholder={searchLabel} aria-label={searchLabel} /></label>
    <NotificationPanel />
  </header>;
}
