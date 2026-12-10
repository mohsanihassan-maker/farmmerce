import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { LayoutDashboard, ShoppingBag, ShoppingCart, Users, Sprout, QrCode, Package, ChefHat, UserRound, ArrowUpRight, ArrowLeft, Menu, X, LogOut, SlidersHorizontal, Wallet, Truck, Search, MapPin } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import SeedMark from '../SeedMark';
import type { WorkspaceUser } from './data';

export const TAB_TITLES: Record<string, string> = { 'buyer-home': 'My account', 'admin-stats': 'Overview', dashboard: 'Supplier overview', marketplace: 'Marketplace', 'my-orders': 'My orders', 'group-purchases': 'My group buys', 'meal-planner': 'Meal planner', promos: 'Food bundles', profile: 'Profile & details', products: 'My products', orders: 'Incoming orders', traceability: 'Traceability', 'admin-users': 'People', 'admin-orders': 'All orders', 'admin-delivery-zones': 'Delivery zones', 'admin-categories': 'Categories', 'admin-recipes': 'Recipes', 'admin-settlements': 'Settlements', settlements: 'My settlements', 'group-deals': 'Group deals', 'admin-bundles': 'Food bundles', 'admin-farmer-requests': 'Supplier requests', logistics: 'Deliveries' };
type NavItem = [string, string, LucideIcon];
const personal: NavItem[] = [['buyer-home', 'Overview', LayoutDashboard], ['marketplace', 'Marketplace', ShoppingBag], ['my-orders', 'My orders', Package], ['group-purchases', 'My group buys', Users], ['promos', 'Food bundles', ShoppingCart], ['meal-planner', 'Meal planner', ChefHat]];
const supplier: NavItem[] = [['dashboard', 'Overview', LayoutDashboard], ['products', 'My products', Sprout], ['orders', 'Incoming orders', ShoppingBag], ['traceability', 'Traceability', QrCode], ['settlements', 'Settlements', Wallet]];
const admin: NavItem[] = [['admin-stats', 'Overview', LayoutDashboard], ['admin-orders', 'Orders', ShoppingBag], ['admin-delivery-zones', 'Delivery zones', MapPin], ['admin-farmer-requests', 'Supplier requests', Sprout], ['traceability', 'Traceability', QrCode], ['admin-users', 'People', Users], ['admin-settlements', 'Settlements', Wallet]];
const catalogue: NavItem[] = [['products', 'My products', Package], ['group-deals', 'Group deals', Users], ['admin-bundles', 'Food bundles', ShoppingCart], ['admin-categories', 'Categories', SlidersHorizontal], ['admin-recipes', 'Recipes', ChefHat]];

export function allowedWorkspaceTabs(role: string) {
  return [...personal, ...(role === 'ADMIN' ? [...admin, ...catalogue] : role === 'FARMER' ? supplier : role === 'DELIVERY' ? [['logistics', 'Deliveries', Truck] as NavItem] : []), ['profile', 'Profile', UserRound] as NavItem].map(item => item[0]);
}

interface Props { user: WorkspaceUser; activeTab: string; onTab: (tab: string) => void; children: ReactNode; onLogout?: () => void; notifications?: ReactNode; preview?: boolean; }
export default function WorkspaceShell({ user, activeTab, onTab, children, onLogout, notifications, preview }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPersonal, setShowPersonal] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const main = useRef<HTMLElement>(null);
  const close = () => { setMenuOpen(false); requestAnimationFrame(() => menuButton.current?.focus()); };
  useEffect(() => {
    const screen = window.matchMedia('(min-width: 768px)');
    const resize = () => { if (screen.matches) setMenuOpen(false); };
    screen.addEventListener('change', resize);
    return () => screen.removeEventListener('change', resize);
  }, []);
  useEffect(() => { main.current?.scrollTo({ top: 0 }); }, [activeTab]);
  useEffect(() => {
    if (!menuOpen) return;
    drawer.current?.querySelector<HTMLButtonElement>('.ws-close')?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if (event.key === 'Tab') {
        const items = Array.from(drawer.current?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled)') || []).filter(el => el.getClientRects().length);
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [menuOpen]);
  const navigate = (tab: string) => { onTab(tab); if (menuOpen) close(); };
  const section = (label: string, items: NavItem[]) => <div className="ws-nav-group"><p>{label}</p>{items.map(([tab, title, Icon]) => <button key={tab} type="button" onClick={() => navigate(tab)} aria-current={activeTab === tab ? 'page' : undefined}><Icon size={17} strokeWidth={1.65} /><span>{title}</span>{activeTab === tab && <i />}</button>)}</div>;
  return <div className="ws-shell">
    {menuOpen && <button className="ws-overlay" aria-label="Close navigation" onClick={close} />}
    <aside ref={drawer} className={`ws-sidebar ${menuOpen ? 'is-open' : ''}`} aria-label="Workspace navigation" role={menuOpen ? 'dialog' : undefined} aria-modal={menuOpen || undefined}>
      <div className="ws-logo-row"><Link to="/" aria-label="Farmmerce home"><img src="/farmmerce-20.png" alt="Farmmerce" /></Link><button className="ws-close" aria-label="Close menu" onClick={close}><X size={21} /></button></div>
      <div className="ws-workspace-label"><span />{user.role === 'ADMIN' ? 'Platform workspace' : user.role === 'FARMER' ? 'Supplier workspace' : 'Your everyday market'}</div>
      <nav aria-label="Dashboard">
        {user.role === 'ADMIN' ? <>{section('Manage', admin)}{section('Catalogue', catalogue)}<button className="ws-personal-toggle" onClick={() => setShowPersonal(!showPersonal)} aria-expanded={showPersonal}><ShoppingBag size={16} />My shopping account <span>{showPersonal ? '−' : '+'}</span></button>{showPersonal && section('Shop & account', personal)}</> : user.role === 'FARMER' ? <>{section('Your business', supplier)}{section('Your shopping', personal.filter(item => ['marketplace','my-orders','group-purchases'].includes(item[0])))}</> : <>{section('Shop & account', personal)}{user.role === 'DELIVERY' && section('Operations', [['logistics', 'Deliveries', Truck]])}</>}
        {section('Account', [['profile', 'Profile & details', UserRound]])}
        <Link className="ws-store-link" to="/"><ArrowLeft size={16} />Back to storefront<ArrowUpRight size={14} /></Link>
      </nav>
      <div className="ws-sidebar-foot"><div className="ws-avatar">{user.name?.[0] || 'F'}</div><div><strong>{user.name}</strong><span>{user.role === 'FARMER' ? 'Supplier' : user.role === 'ADMIN' ? 'Administrator' : 'Member'}</span></div>{onLogout && <button aria-label="Sign out" onClick={onLogout}><LogOut size={17} /></button>}</div>
    </aside>
    <div className="ws-body" inert={menuOpen ? true : undefined}>
      <header className="ws-header"><div><button ref={menuButton} className="ws-menu" aria-label="Open navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu size={22} /></button><span className="ws-breadcrumb">Workspace <span>/</span></span><h1>{TAB_TITLES[activeTab] || 'Overview'}</h1></div><div className="ws-header-actions"><span className="ws-prelaunch"><SeedMark />Pre-launch</span><Link to="/trace" aria-label="Look up a source record" title="Trace a product"><Search size={18} /></Link>{notifications || <Link to="/cart" aria-label="Open basket"><ShoppingCart size={19} /></Link>}</div></header>
      {preview && <div className="ws-preview-note">Design preview · Account figures are illustrative · Management changes disabled</div>}
      <main ref={main} id="workspace-main" className="ws-main"><div className="ws-content">{children}</div><div className="ws-page-foot"><span>Farmmerce. A better market, from the ground up.</span><Link to="/trace">Trace a product <ArrowUpRight size={13} /></Link></div></main>
      {user.role === 'BUYER' && <nav className="ws-bottom-nav" aria-label="Quick navigation">{personal.slice(0,4).map(([tab, title, Icon]) => <button key={tab} onClick={() => navigate(tab)} aria-current={activeTab === tab ? 'page' : undefined}><Icon size={19}/><span>{title === 'My group buys' ? 'Group buys' : title}</span></button>)}</nav>}
    </div>
  </div>;
}
