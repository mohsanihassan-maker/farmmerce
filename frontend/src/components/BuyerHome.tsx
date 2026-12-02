import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Search, ShoppingCart, Package, Users, QrCode, ChefHat, Sprout, Leaf, Egg } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import FoodBundleSelector from './FoodBundleSelector';
import ProductCard from './ProductCard';
import SeedMark from './SeedMark';
import type { MarketSegment } from './MarketplaceView';
import { DataState, Metric } from './workspace/Overview';
import { useWorkspaceData, money, date, statusName, type WorkspaceSummary, type WorkspaceUser } from './workspace/data';

interface Props { setActiveTab: (tab: string) => void; onSearch?: (query: string) => void; onBrowse?: (segment: MarketSegment) => void; sample?: WorkspaceSummary; sampleProducts?: any[]; previewUser?: WorkspaceUser; }
export default function BuyerHome({ setActiveTab, onSearch, onBrowse, sample, sampleProducts, previewUser }: Props) {
  const { user: signedIn } = useAuth();
  const user = previewUser || signedIn;
  const { itemCount, addToCart } = useCart();
  const state = useWorkspaceData<WorkspaceSummary>('/workspace/summary', sample);
  const products = useWorkspaceData<any[]>('/products?sort=newest&limit=4', sampleProducts);
  const [query, setQuery] = useState('');
  const data = state.data;
  return <div className="ws-buyer-home">
    <div className="ws-buyer-hero"><div><p className="ws-eyebrow">Your everyday market</p><h2>Hello, {user?.name.split(' ')[0] || 'there'}.<br/><em>What’s growing today?</em></h2><p>Good food for your table. The right inputs for your farm.<br className="ws-desktop-break"/> A market that brings it all a little closer.</p><form className="ws-buyer-search" onSubmit={event => {event.preventDefault();onSearch ? onSearch(query.trim()) : setActiveTab('marketplace');}}><Search size={18}/><input value={query} onChange={event => setQuery(event.target.value)} aria-label="Search the marketplace" placeholder="Try tomatoes, seeds or fresh eggs"/><button aria-label="Search marketplace"><ArrowRight size={19}/></button></form></div><div className="ws-buyer-hero-art"><SeedMark/><span>ROOTED IN<br/>GOOD THINGS.</span><i>Farmmerce</i></div></div>
    <div className="ws-segment-strip">{[{name:'Fresh produce',note:'For your table',icon:Leaf,segment:'produce' as MarketSegment},{name:'Agricultural inputs',note:'For your next harvest',icon:Sprout,segment:'inputs' as MarketSegment},{name:'Livestock & protein',note:'For farm and family',icon:Egg,segment:'livestock' as MarketSegment}].map(({name,note,icon:Icon,segment}) => <button key={name} onClick={() => onBrowse ? onBrowse(segment) : setActiveTab('marketplace')}><Icon size={23} strokeWidth={1.3}/><span><strong>{name}</strong><small>{note}</small></span><ArrowUpRight size={16}/></button>)}</div>
    <DataState {...state}/>{data && <div className="ws-metrics ws-buyer-metrics"><Metric label="Open orders" value={data.openOrders} note="Awaiting completion" icon={Package}/><Metric label="Completed orders" value={data.deliveredOrders} note="Recorded as delivered" icon={ShoppingCart}/><Metric label="In your basket" value={itemCount} note="Ready when you are" icon={ShoppingCart}/></div>}
    <section className="ws-panel"><div className="ws-section-top"><div><p className="ws-eyebrow">Your account, made simple</p><h3>Pick up where you left off.</h3></div></div><div className="ws-shortcuts">{[{title:'My orders',text:'Items, fulfilment and source records',tab:'my-orders',icon:Package},{title:'My group buys',text:'The groups you’ve joined',tab:'group-purchases',icon:Users},{title:'Meal planner',text:'Make a plan for the week',tab:'meal-planner',icon:ChefHat}].map(({title,text,tab,icon:Icon}) => <button key={tab} onClick={() => setActiveTab(tab)}><Icon size={22}/><strong>{title}</strong><span>{text}</span><ArrowUpRight size={15}/></button>)}</div></section>
    {data && <section className="ws-panel"><div className="ws-section-top"><div><p className="ws-eyebrow">From your order book</p><h3>Recent orders</h3></div><button className="ws-text-link" onClick={() => setActiveTab('my-orders')}>All orders<ArrowUpRight size={15}/></button></div>{data.recentOrders.length ? <div className="ws-buyer-recent">{data.recentOrders.slice(0,3).map(order => <button key={order.id} onClick={() => setActiveTab('my-orders')}><span className="ws-icon-disc"><Package size={19}/></span><span><strong>Order #{order.id}</strong><small>{date(order.createdAt)} · {money(order.totalAmount)}</small></span><span className={`ws-status ws-status-${order.status.toLowerCase()}`}>{statusName(order.status)}</span><ArrowUpRight size={15}/></button>)}</div> : <div className="ws-empty ws-empty-compact"><Package size={26}/><h3>Your first order belongs here.</h3><p>Find something for your table or your next harvest.</p><button className="ws-text-link" onClick={() => setActiveTab('marketplace')}>Explore the marketplace<ArrowRight size={15}/></button></div>}</section>}
    <section className="ws-bundles-section"><fieldset disabled={!!previewUser}><FoodBundleSelector isCompact/></fieldset></section>
    <div className="ws-buyer-source"><div className="ws-icon-disc"><QrCode size={24}/></div><div><p className="ws-eyebrow">A little more knowledge</p><h3>Know where your food begins.</h3><p>Scan a batch QR label or look up a source code to see the recorded origin and handling history.</p></div><Link className="ws-secondary" to="/trace">Trace a product<ArrowUpRight size={15}/></Link></div>
    <section><div className="ws-section-top"><div><p className="ws-eyebrow">Explore the market</p><h3>A fresh place to start.</h3></div><button className="ws-text-link" onClick={() => setActiveTab('marketplace')}>Shop all<ArrowUpRight size={15}/></button></div><DataState {...products}/>{products.data && (products.data.length ? <div className="ws-featured-products">{products.data.slice(0,4).map(product => <ProductCard key={product.id} product={product} onAddToCart={() => {if(!previewUser)addToCart(product);}}/>)}</div> : <div className="ws-empty ws-panel"><p>New listings will appear here when available.</p></div>)}</section>
    <p className="ws-inline-note">Farmmerce is preparing to launch. Availability, delivery arrangements and pickup options must be confirmed before fulfilment.</p>
  </div>;
}
