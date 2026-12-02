import { useEffect, useRef, useState } from 'react';
import { Bell, Check, X } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';

export default function WorkspaceNotifications() {
  const { notifications, unreadCount, markRead, markAllRead, error, refresh } = useNotifications();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', key);
    return () => {document.removeEventListener('pointerdown', outside);document.removeEventListener('keydown', key);};
  }, [open]);
  return <div className="ws-notifications" ref={root}><button ref={toggle} aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}><Bell size={19}/>{unreadCount > 0 && <span className="ws-notification-count">{unreadCount > 9 ? '9+' : unreadCount}</span>}</button>{open && <section className="ws-notification-panel" aria-label="Notifications"><div><h2>Notifications</h2><button aria-label="Close notifications" onClick={() => {setOpen(false);toggle.current?.focus();}}><X size={17}/></button></div>{error && <div role="alert" className="ws-notification-error"><p>{error}</p><button className="ws-text-link" onClick={refresh}>Retry</button></div>}{unreadCount > 0 && <button className="ws-text-link ws-mark-all" onClick={markAllRead}><Check size={14}/>Mark all read</button>}<div className="ws-notification-items">{notifications.length ? notifications.map(item => <button key={item.id} className={item.read ? '' : 'is-unread'} onClick={() => markRead(item.id)}><strong>{item.title}</strong><p>{item.body}</p><small>{new Date(item.createdAt).toLocaleString('en-NG')}{!item.read && ' · Unread'}</small></button>) : !error && <p className="ws-no-notifications">You’re all caught up. Updates will appear here.</p>}</div></section>}</div>;
}
