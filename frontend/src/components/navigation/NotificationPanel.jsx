import { useState } from 'react';
import { Bell, Check, X } from 'lucide-react';

const initialNotifications = [
  { id: 'notice-1', title: 'New table request', detail: 'Table 04 · drinking water', read: false },
  { id: 'notice-2', title: 'Inventory running low', detail: 'Arborio rice · 6 kg remaining', read: false },
  { id: 'notice-3', title: 'Reservation confirmed', detail: 'Jordan Lee · 7:00 PM', read: true },
];

export function NotificationPanel() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);
  const unread = notifications.filter((notification) => !notification.read).length;
  const markRead = (id) => setNotifications((current) => current.map((item) => item.id === id ? { ...item, read: true } : item));

  return <div className="ui-notification-wrap">
    <button type="button" className="ui-icon-button ui-notification-trigger" aria-label={`Notifications, ${unread} unread`} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <Bell size={18} />{unread > 0 && <span>{unread}</span>}
    </button>
    {open && <section className="ui-notification-panel" aria-label="Notifications">
      <header><div><strong>Notifications</strong><small>{unread} unread</small></div><button type="button" className="ui-icon-button" aria-label="Close notifications" onClick={() => setOpen(false)}><X size={16} /></button></header>
      {notifications.map((notice) => <article className={notice.read ? '' : 'unread'} key={notice.id}><div><strong>{notice.title}</strong><span>{notice.detail}</span></div>{!notice.read && <button type="button" aria-label={`Mark ${notice.title} read`} onClick={() => markRead(notice.id)}><Check size={15} /></button>}</article>)}
    </section>}
  </div>;
}
