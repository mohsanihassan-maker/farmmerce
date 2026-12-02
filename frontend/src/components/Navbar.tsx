import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ShoppingBag, ArrowUpRight, Bell, Check, LogOut, LayoutDashboard, Download } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNotifications } from '../context/NotificationContext';
import Logo from './Logo';
import SeedMark from './SeedMark';
import { ANNOUNCEMENT } from '../config';

const links = [
  { label: 'Home', to: '/' },
  { label: 'Marketplace', to: '/market' },
  { label: 'Food bundles', to: '/#bundles' },
  { label: 'Meal planner', to: '/meal-planner' },
  { label: 'Traceability', to: '/trace' },
  { label: 'How it works', to: '/#how-it-works' }
];
export default function Navbar() {
  const [open,setOpen] = useState(false);
  const [notificationsOpen,setNotificationsOpen] = useState(false);
  const [install,setInstall] = useState<any>(null);
  const {user,isAuthenticated,logout} = useAuth();
  const {itemCount} = useCart();
  const {notifications,unreadCount,markRead,markAllRead} = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => { const handler = (event: Event) => { event.preventDefault(); setInstall(event); }; window.addEventListener('beforeinstallprompt',handler); return () => window.removeEventListener('beforeinstallprompt',handler); },[]);
  useEffect(() => { setOpen(false); setNotificationsOpen(false); },[location.pathname,location.hash]);
  useEffect(() => { const close = (event: KeyboardEvent) => { if(event.key==='Escape') { setOpen(false);setNotificationsOpen(false); } }; window.addEventListener('keydown',close); return () => window.removeEventListener('keydown',close); },[]);
  const signOut = () => { logout(); navigate('/'); setOpen(false); };
  const installApp = async () => { if(!install) return; await install.prompt(); const result = await install.userChoice; if(result.outcome==='accepted') setInstall(null); };
  const isExternalAnnouncement = /^https?:\/\//i.test(ANNOUNCEMENT.link);
  const announcementContent = <>
    <span><SeedMark/> {ANNOUNCEMENT.text}{ANNOUNCEMENT.link && <ArrowUpRight size={12} aria-hidden="true"/>}</span>
    {ANNOUNCEMENT.badge && <span className="brand-launch"><i/> {ANNOUNCEMENT.badge}</span>}
  </>;
  return <header className={`brand-header${ANNOUNCEMENT.enabled ? '' : ' brand-header--no-announcement'}`} id="top">
    {ANNOUNCEMENT.enabled && (
      ANNOUNCEMENT.link ? (
        isExternalAnnouncement ? (
          <a className="brand-announcement brand-announcement-link" href={ANNOUNCEMENT.link} target="_blank" rel="noopener noreferrer">{announcementContent}</a>
        ) : (
          <Link className="brand-announcement brand-announcement-link" to={ANNOUNCEMENT.link}>{announcementContent}</Link>
        )
      ) : (
        <div className="brand-announcement">{announcementContent}</div>
      )
    )}
    <nav className="brand-nav" aria-label="Primary navigation">
      <Link to="/" className="brand-logo-link" aria-label="Farmmerce"><Logo variant="dark" className="brand-nav-logo"/></Link>
      <div className="brand-nav-links">{links.map(link=><Link key={link.to} to={link.to} aria-current={location.pathname+location.hash===link.to?'page':undefined}>{link.label}</Link>)}</div>
      <div className="brand-nav-actions">
        <Link to="/cart" className="brand-cart-link" aria-label={`Shopping cart with ${itemCount} items`}><ShoppingBag size={20}/><span className="brand-cart-word">Basket</span><span className="brand-cart-count">{itemCount}</span></Link>
        <div className="brand-desktop-account">{isAuthenticated ? <><Link to="/dashboard" className="brand-account-link"><LayoutDashboard size={17}/>{user?.name?.split(' ')[0] || 'Dashboard'}</Link><button className="brand-icon-button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={()=>setNotificationsOpen(!notificationsOpen)}><Bell size={19}/>{unreadCount>0&&<i className="notification-dot"/>}</button></> : <><Link to="/login" className="brand-account-link">Sign in</Link><Link to="/register" className="brand-join-link">Join Farmmerce <ArrowUpRight size={15}/></Link></>}</div>
        {install&&<button className="brand-icon-button brand-install-button" onClick={installApp} aria-label="Install Farmmerce"><Download size={18}/></button>}<button className="brand-menu-toggle" aria-label={open?'Close navigation':'Open navigation'} aria-expanded={open} aria-controls="brand-mobile-navigation" onClick={()=>setOpen(!open)}>{open?<X size={23}/>:<Menu size={23}/>}</button>
      </div>
    </nav>
    <AnimatePresence>{open&&<motion.div id="brand-mobile-navigation" className="brand-mobile-nav" initial={{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}}><p className="brand-kicker">Your next good find</p>{links.map((link,i)=><Link key={link.to} to={link.to} onClick={()=>setOpen(false)}><span>0{i+1}</span>{link.label}<ArrowUpRight size={20}/></Link>)}<div className="brand-mobile-account">{isAuthenticated?<><Link to="/dashboard"><LayoutDashboard size={17}/>Dashboard</Link>{user?.role==='ADMIN'&&<Link to="/admin">Admin workspace</Link>}<button onClick={()=>{setOpen(false);setNotificationsOpen(true);}}><Bell size={17}/>Notifications {unreadCount>0?`(${unreadCount})`:''}</button><button onClick={signOut}><LogOut size={17}/>Sign out</button></>:<><Link to="/login">Sign in</Link><Link to="/register">Create an account <ArrowUpRight size={16}/></Link></>}{install&&<button onClick={installApp}><Download size={17}/>Install Farmmerce</button>}</div></motion.div>}</AnimatePresence>
    <AnimatePresence>{notificationsOpen&&<><button className="brand-notification-backdrop" aria-label="Close notifications" onClick={()=>setNotificationsOpen(false)}/><motion.section className="brand-notifications" aria-label="Your notifications" initial={{opacity:0,y:-6}} animate={{opacity:1,y:0}} exit={{opacity:0}}><div><h2>Notifications</h2><button className="brand-icon-button" aria-label="Close notifications" onClick={()=>setNotificationsOpen(false)}><X size={18}/></button></div>{unreadCount>0&&<button className="brand-mark-read" onClick={markAllRead}><Check size={14}/> Mark all read</button>}<ul>{notifications.length===0?<li>You're all caught up. New updates will appear here.</li>:notifications.map(n=><li key={n.id}><button onClick={()=>markRead(n.id)} className={!n.read?'unread':''}><strong>{n.title}</strong><p>{n.body}</p><time>{new Date(n.createdAt).toLocaleString()}</time></button></li>)}</ul><div className="brand-notification-actions">{user?.role==='ADMIN'&&<Link to="/admin">Admin workspace</Link>}{install&&<button onClick={installApp}>Install app</button>}<button onClick={signOut}>Sign out</button></div></motion.section></>}</AnimatePresence>
  </header>;
}
