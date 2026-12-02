import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Package, QrCode, Sprout, Users, ShoppingBag, RefreshCw, AlertCircle, Clock, Check } from 'lucide-react';
import SeedMark from '../SeedMark';
import { useWorkspaceData, money, date, statusName, type WorkspaceSummary, type WorkspaceUser } from './data';

export function DataState({ loading, error, retry }: { loading?: boolean; error?: string; retry: () => void }) {
  if (loading) return <div className="ws-loading" role="status"><span className="ws-loading-line"/><p>Loading your workspace…</p></div>;
  if (error) return <div className="ws-error" role="alert"><AlertCircle size={21}/><div><strong>This page could not be loaded</strong><p>{error}</p></div><button onClick={retry}><RefreshCw size={15}/>Retry</button></div>;
  return null;
}
export function Metric({ label, value, note, icon: Icon }: { label: string; value: string | number; note: string; icon: typeof Package }) {
  return <div className="ws-metric"><div><span>{label}</span><Icon size={18} strokeWidth={1.5}/></div><strong>{value}</strong><p>{note}</p></div>;
}
export function RecentOrders({ data, onTab }: { data: WorkspaceSummary; onTab: (tab: string) => void }) {
  return <section className="ws-panel"><div className="ws-section-top"><div><p className="ws-eyebrow">Order book</p><h3>Latest orders</h3></div><button className="ws-text-link" onClick={() => onTab('admin-orders')}>View all<ArrowUpRight size={16}/></button></div>{data.recentOrders.length ? <div className="ws-order-table-wrap"><table className="ws-order-table"><thead><tr><th>Order / customer</th><th>Date</th><th>Status</th><th>Order value</th></tr></thead><tbody>{data.recentOrders.map(order => <tr key={order.id}><td><button onClick={() => onTab('admin-orders')} className="ws-text-link">#{order.id} <ArrowUpRight size={13}/></button><small>{order.buyer?.name || 'Customer'}</small></td><td>{date(order.createdAt)}</td><td><span className={`ws-status ws-status-${order.status.toLowerCase()}`}>{statusName(order.status)}</span></td><td>{money(order.totalAmount)}</td></tr>)}</tbody></table></div> : <div className="ws-empty"><ShoppingBag size={28}/><h3>No orders recorded yet</h3><p>New orders will appear here when customers check out.</p></div>}</section>;
}
export default function Overview({ user, onTab, sample }: { user: WorkspaceUser; onTab: (tab: string) => void; sample?: WorkspaceSummary }) {
  const admin = user.role === 'ADMIN';
  const state = useWorkspaceData<WorkspaceSummary>(`/workspace/summary?mode=${admin ? 'admin' : 'supplier'}`, sample);
  const data = state.data;
  return <div className="ws-overview"><div className="ws-page-intro"><div><p className="ws-eyebrow">{admin ? 'The bigger picture' : 'Your business, at a glance'}</p><h2>{admin ? 'Good things start' : `Hello, ${user.name.split(' ')[0]}.`}<br/><em>{admin ? 'with the details.' : 'Let’s grow from here.'}</em></h2><p>{admin ? 'A clear view of your market, and what needs your attention.' : 'Keep your listings, incoming orders and source records in step.'}</p></div><div className="ws-intro-seed"><SeedMark/><span>GROW WITH CARE</span></div></div>
    <DataState {...state}/>{data && <>
      <div className="ws-section-meta"><span>{sample ? 'Illustrative workspace overview' : 'Live workspace overview'}</span><button className="ws-text-link" onClick={state.retry}><RefreshCw size={13}/>Refresh</button></div>
      <div className="ws-metrics"><Metric label="Open orders" value={data.openOrders} note="Awaiting completion" icon={ShoppingBag}/><Metric label={admin ? 'Recorded order value' : 'Product listings'} value={admin ? money(data.recordedOrderValue || 0) : data.productCount || 0} note={admin ? 'All statuses · not paid revenue' : 'Your current catalogue'} icon={Package}/><Metric label={admin ? 'Supplier requests' : 'Low-stock listings'} value={admin ? data.applications || 0 : data.lowStock || 0} note={admin ? 'Awaiting a review' : '5 units or fewer remaining'} icon={Sprout}/><Metric label="Published batches" value={data.publishedBatches || 0} note="Source records shared with buyers" icon={QrCode}/></div>
      <div className="ws-overview-grid"><section className="ws-panel ws-attention"><div className="ws-section-top"><div><p className="ws-eyebrow">Your next steps</p><h3>Needs attention</h3></div><span className="ws-icon-disc"><Clock size={18}/></span></div>{[
        { label: 'Orders to fulfil', note: 'Review the order book and coordinate fulfilment.', count: data.openOrders, tab: admin ? 'admin-orders' : 'orders' },
        { label: 'Source records to complete', note: 'Listings without an active, published batch.', count: data.missingSource || 0, tab: 'traceability' },
        { label: 'Batches on hold', note: 'Check handling notes before making changes.', count: data.heldBatches || 0, tab: 'traceability' },
        { label: admin ? 'Supplier applications' : 'Stock to review', note: admin ? 'Check supplier details before approving.' : 'Listings with 5 units or fewer remaining.', count: admin ? data.applications || 0 : data.lowStock || 0, tab: admin ? 'admin-farmer-requests' : 'products' }
      ].map(item => <button className="ws-attention-row" key={item.label} onClick={() => onTab(item.tab)}><span className={`ws-count ${!item.count ? 'is-clear' : ''}`}>{item.count || <Check size={15}/>}</span><span><strong>{item.label}</strong><small>{item.note}</small></span><ArrowUpRight size={17}/></button>)}</section>
      <section className="ws-source-card"><QrCode size={27} strokeWidth={1.4}/><p className="ws-eyebrow">Know the source</p><h3>Every batch.<br/> <em>A clearer story.</em></h3><p>Record the source, dates and handling of each consignment. Review drafts before sharing a QR label with buyers.</p><div className="ws-source-numbers"><span><strong>{data.draftBatches || 0}</strong>Private drafts</span><span><strong>{data.heldBatches || 0}</strong>On hold</span></div><button onClick={() => onTab('traceability')}>Manage traceability<ArrowRight size={17}/></button></section></div>
      {admin ? <RecentOrders data={data} onTab={onTab}/> : <section className="ws-panel"><div className="ws-section-top"><h3>Keep your market moving</h3></div><div className="ws-shortcuts"><button onClick={() => onTab('products')}><Package/><strong>Manage products</strong><span>Prices, stock and new listings</span><ArrowUpRight size={16}/></button><button onClick={() => onTab('orders')}><ShoppingBag/><strong>Incoming orders</strong><span>Review your items and buyer details</span><ArrowUpRight size={16}/></button></div></section>}
      {admin && <div className="ws-operating-note"><Users size={19}/><p><strong>{data.farmerCount || 0} suppliers · {data.userCount || 0} registered members.</strong> {data.lowStock || 0} listings have low stock. {data.pendingSettlements || 0} settlements are pending review. These counts do not confirm launch readiness.</p><button className="ws-text-link" onClick={() => onTab('admin-settlements')}>Review settlements<ArrowUpRight size={14}/></button></div>}
      <p className="ws-updated">Updated {new Date(data.updatedAt).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })} · Refresh to see the latest activity.</p>
    </>}
    <Link className="ws-subtle-link" to="/">Visit the storefront <ArrowUpRight size={14}/></Link>
  </div>;
}
