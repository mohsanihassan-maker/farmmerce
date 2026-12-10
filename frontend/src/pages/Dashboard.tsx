import PeoplePanel from '../components/workspace/PeoplePanel';
import DeliveryZonesPanel from '../components/workspace/DeliveryZonesPanel';
import { DataState } from '../components/workspace/Overview';
import WorkspaceShell, { allowedWorkspaceTabs } from '../components/workspace/WorkspaceShell';
import Overview from '../components/workspace/Overview';
import OrdersPanel from '../components/workspace/OrdersPanel';
import GroupPurchases from '../components/workspace/GroupPurchases';
import WorkspaceNotifications from '../components/workspace/WorkspaceNotifications';
import TraceabilityPanel from '../components/TraceabilityPanel';
import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import {
    Package,
    ShoppingBag,
    QrCode,
    X,
    Truck,
    ShoppingCart,
    ChefHat,
    Navigation,
    CheckCircle,
    Filter,
    Users,
    Sprout,
    Clock,
    MapPin,
    Check
} from 'lucide-react';
import { motion } from 'framer-motion';
import ProductForm from '../components/ProductForm';
import ProfileForm from '../components/ProfileForm';
import { useAuth } from '../context/AuthContext';
import MarketplaceView, { type MarketSegment } from '../components/MarketplaceView';
import BuyerHome from '../components/BuyerHome';
import MealPlannerEmbed from '../components/MealPlannerEmbed';
import FoodBundleSelector from '../components/FoodBundleSelector';
import { QRCodeCanvas } from 'qrcode.react';
import { api } from '../api';


export default function Dashboard() {
    const { user, isAuthenticated, loading, logout } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const defaultTab = user?.role === 'ADMIN' ? 'admin-stats' : user?.role === 'FARMER' ? 'dashboard' : user?.role === 'DELIVERY' ? 'logistics' : 'buyer-home';
    const requestedTab = searchParams.get('tab') || defaultTab;
    const activeTab = allowedWorkspaceTabs(user?.role || 'BUYER').includes(requestedTab) ? requestedTab : defaultTab;
    const setActiveTab = (tab: string) => setSearchParams({ tab });
    const [marketSearch, setMarketSearch] = useState('');
    const [marketSegment, setMarketSegment] = useState<MarketSegment>('all');
    const [orders, setOrders] = useState<any[]>([]);
    const [myProducts, setMyProducts] = useState<any[]>([]);
    const [selectedQr, setSelectedQr] = useState<any>(null);
    const [editingProduct, setEditingProduct] = useState<any>(null);
    const [statusMessage, setStatusMessage] = useState('');
    const qrDialog = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!selectedQr) return;
        const previous = document.activeElement as HTMLElement | null;
        qrDialog.current?.querySelector<HTMLButtonElement>('button')?.focus();
        const key = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setSelectedQr(null);
            if (event.key === 'Tab') {
                const items = Array.from(qrDialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]') || []);
                const first = items[0], last = items[items.length - 1];
                if (event.shiftKey && document.activeElement === first) {event.preventDefault();last?.focus();}
                else if (!event.shiftKey && document.activeElement === last) {event.preventDefault();first?.focus();}
            }
        };
        document.addEventListener('keydown',key);
        return () => {document.removeEventListener('keydown',key);requestAnimationFrame(() => previous?.focus());};
    },[selectedQr]);
    const [availableTasks, setAvailableTasks] = useState<any[]>([]);
    const [allCategories, setAllCategories] = useState<any[]>([]);
    const [allRecipes, setAllRecipes] = useState<any[]>([]);
    const [pendingSettlements, setPendingSettlements] = useState<any[]>([]);
    const [allSettlements, setAllSettlements] = useState<any[]>([]);
    const [allDeals, setAllDeals] = useState<any[]>([]);
    const [allBundles, setAllBundles] = useState<any[]>([]);
    const [panelEnabled, setPanelEnabled] = useState(false);
    const [pendingApplications, setPendingApplications] = useState<any[]>([]);
    const [bundleForm, setBundleForm] = useState<any>({ name: '', familySize: '', price: '', savings: '', color: 'from-blue-500 to-indigo-600', badge: '', imageUrl: '', items: '[]' });
    const navigate = useNavigate();

    const fetchLogisticsTasks = () => {
        if (!user) return;
        // Fetch available tasks (unassigned)
        api.request(`/logistics/available`)
            .then(res => res.json())
            .then(data => setAvailableTasks(data))
            .catch(err => console.error(err));

        // Fetch assigned tasks (to this agent)
        api.request(`/logistics/tasks/${user.id}`)
            .then(res => res.json())
            .then(data => setOrders(data)) // Reusing orders state for assigned tasks
            .catch(err => console.error(err));
    };

    const [legacyLoading, setLegacyLoading] = useState(false);
    const [legacyError, setLegacyError] = useState('');
    const [legacyRevision, setLegacyRevision] = useState(0);
    const legacyTabs = ['products','admin-farmer-requests','admin-categories','admin-recipes','admin-settlements','settlements','group-deals','admin-bundles'];
    const legacy = legacyTabs.includes(activeTab);
    useEffect(() => {
        if (!user || !legacy) return;
        const controller = new AbortController();
        let current = true;
        setLegacyLoading(true); setLegacyError('');
        const list = async (path: string, setter: (data: any[]) => void, own = false) => {
            const response = await api.get(path, { signal: controller.signal });
            const data = await response.json();
            if (!response.ok || !Array.isArray(data)) throw new Error(data.error || 'This page could not be loaded.');
            if (current) setter(own ? data.filter((item: any) => item.farmerId === user.id) : data);
        };
        const jobs: Promise<void>[] = [];
        if (activeTab === 'products') jobs.push(list('/products',setMyProducts,true));
        if (activeTab === 'admin-farmer-requests') jobs.push(list('/admin/applications',setPendingApplications));
        if (activeTab === 'admin-categories') jobs.push(list('/categories',setAllCategories));
        if (activeTab === 'admin-recipes') jobs.push(list('/recipes',setAllRecipes));
        if (activeTab === 'admin-settlements' || activeTab === 'settlements') jobs.push(list('/settlements/pending',setPendingSettlements),list('/settlements',setAllSettlements));
        if (activeTab === 'admin-bundles') jobs.push(list('/bundles',setAllBundles));
        if (activeTab === 'group-deals' || activeTab === 'admin-bundles') {
            jobs.push(list('/group-deals',setAllDeals),list('/products',setMyProducts));
            jobs.push(api.get('/group-deals/panel-enabled',{signal:controller.signal}).then(async response => {const data=await response.json();if(!response.ok)throw new Error(data.error || 'Settings unavailable.');if(current)setPanelEnabled(!!data.enabled);}));
        }
        Promise.all(jobs).catch(error => {if(current)setLegacyError(error.message || 'Connection unavailable. Please retry.');}).finally(()=>{if(current)setLegacyLoading(false);});
        return () => {current=false;controller.abort();};
    }, [activeTab,user,legacyRevision]);
    useEffect(() => { if (activeTab === 'logistics') fetchLogisticsTasks(); }, [activeTab,user]);

    const handleCreateProduct = async (data: any) => {
        if (!user) return;
        try {
            const productData = { ...data, farmerId: user.id };
            const response = await api.request(`/products`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(productData)
            });
            if (response.ok) {
                setStatusMessage('Product listing published.');
                setLegacyRevision(v => v + 1);
            } else {
                const err = await response.json().catch(() => ({}));
                setStatusMessage(err.error || 'Failed to create product.');
            }
        } catch (error) {
            console.error('Error:', error);
            setStatusMessage('Error creating product.');
        }
    };

    const handleUpdateProduct = async (productId: number, updates: any) => {
        try {
            const res = await api.patch(`/products/${productId}`, updates);
            if (res.ok) {
                const updated = await res.json();
                setMyProducts(prev => prev.map(p => (p.id === productId ? { ...p, ...updated } : p)));
                setEditingProduct(null);
                setStatusMessage('Product updated.');
            } else {
                const err = await res.json().catch(() => ({}));
                setStatusMessage(err.error || 'Failed to update product.');
            }
        } catch {
            setStatusMessage('Error updating product.');
        }
    };

    const handleDeleteProduct = async (productId: number) => {
        try {
            const res = await api.delete(`/products/${productId}`);
            if (res.ok) {
                const data = await res.json();
                if (data.archived) {
                    setMyProducts(prev => prev.map(p => (p.id === productId ? { ...p, stock: 0 } : p)));
                    setStatusMessage('Product has past orders — stock set to 0 (archived).');
                } else {
                    setMyProducts(prev => prev.filter(p => p.id !== productId));
                    setStatusMessage('Product deleted.');
                }
            }
        } catch {
            setStatusMessage('Could not remove product.');
        }
    };

    // Redirect if not logged in
    useEffect(() => {
        if (!loading && !isAuthenticated) {
            navigate('/login');
        }
    }, [isAuthenticated, loading, navigate]);

    if (loading || !user) {
        return (
            <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center gap-5">
                <img src="/farmmerce-20.png" alt="Farmmerce" className="h-10 w-auto object-contain opacity-60 animate-pulse" />
                <div className="flex gap-2">
                    {[0, 1, 2].map(i => (
                        <div key={i} className="w-2 h-2 bg-brand-dark rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                </div>
                <p className="text-brand-dark/45 font-bold text-xs uppercase tracking-widest">Loading workspace…</p>
            </div>
        );
    }

    return (
        <WorkspaceShell user={user} activeTab={activeTab} onTab={setActiveTab} onLogout={logout} notifications={<WorkspaceNotifications/>}>
            {/* QR Modal */}
            {selectedQr && (
                <div ref={qrDialog} role="dialog" aria-modal="true" aria-labelledby="product-source-title" className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/70 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-brand-dark/10">
                        <div className="p-6 sm:p-8 text-center relative">
                            <button
                                onClick={() => setSelectedQr(null)}
                                aria-label="Close QR modal"
                                className="absolute top-5 right-5 p-2 rounded-xl bg-[#FAF8F5] text-brand-dark/50 hover:text-brand-dark transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <div className="mb-6">
                                <div className="inline-flex p-3.5 bg-brand-light/40 rounded-2xl mb-3 text-brand-dark">
                                    <QrCode className="w-7 h-7" />
                                </div>
                                <h3 id="product-source-title" className="text-2xl font-display font-black text-brand-dark tracking-tight">Product source record</h3>
                                <p className="text-brand-dark/55 text-xs font-medium mt-0.5">View recorded product origins and handling</p>
                            </div>

                            <div className="flex flex-col items-center gap-6 px-2">
                                <div className="p-5 bg-[#FAF8F5] rounded-3xl border border-brand-dark/15">
                                    <QRCodeCanvas
                                        value={`${window.location.origin}/trace/${selectedQr.traceabilityId}`}
                                        size={200}
                                        level="H"
                                        includeMargin={true}
                                        className="rounded-xl"
                                    />
                                </div>

                                <div className="w-full space-y-3">
                                    <div className="p-4 bg-brand-dark rounded-2xl text-left">
                                        <p className="text-[10px] font-bold text-brand-light uppercase tracking-widest mb-0.5">Product Identity</p>
                                        <h4 className="text-white font-display font-bold text-base">{selectedQr.name}</h4>
                                        <p className="text-white/55 text-xs mt-0.5 font-mono">ID: {selectedQr.traceabilityId}</p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            onClick={() => {setSelectedQr(null);setActiveTab('traceability');}}
                                            className="flex items-center justify-center gap-2 px-5 py-3.5 bg-[#FAF8F5] border border-brand-dark/12 rounded-xl text-xs font-bold text-brand-dark hover:bg-gray-100 transition-all"
                                        >
                                            <Package size={16} />
                                            Manage Batches
                                        </button>
                                        <Link
                                            to={`/trace/${selectedQr.traceabilityId}`}
                                            target="_blank"
                                            className="flex items-center justify-center gap-2 px-5 py-3.5 bg-brand-light text-brand-dark rounded-xl text-xs font-bold hover:bg-brand-dark hover:text-white transition-all"
                                        >
                                            View Public Record
                                        </Link>
                                    </div>
                                </div>

                                <div className="w-full pt-5 border-t border-brand-dark/10 text-left">
                                    <p className="text-sm text-brand-dark/65 leading-relaxed">This code opens the product record. For a particular harvest or consignment, create a batch in Traceability and print its own QR label.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

                    {activeTab === 'buyer-home' && <BuyerHome setActiveTab={setActiveTab} onSearch={query => {setMarketSearch(query);setMarketSegment('all');setActiveTab('marketplace');}} onBrowse={segment => {setMarketSearch('');setMarketSegment(segment);setActiveTab('marketplace');}} />}

                    {statusMessage && (
                        <div role="status" className="mb-4 px-4 py-3 rounded-xl bg-brand-light/40 border border-brand-dark/15 text-brand-dark text-xs font-bold flex items-center justify-between">
                            <span>{statusMessage}</span>
                            <button type="button" onClick={() => setStatusMessage('')} aria-label="Dismiss message" className="p-1 hover:bg-brand-dark/10 rounded">
                                <X size={14} />
                            </button>
                        </div>
                    )}

                    {legacy && <DataState loading={legacyLoading} error={legacyError} retry={() => setLegacyRevision(value => value + 1)}/>}
                    <div className={`ws-legacy-content ${activeTab === 'buyer-home' || (legacy && (legacyLoading || !!legacyError)) ? 'hidden' : ''}`}>
                        {activeTab === 'marketplace' && <MarketplaceView initialSearch={marketSearch} initialSegment={marketSegment} />}
                        {activeTab === 'meal-planner' && <MealPlannerEmbed />}
                        {activeTab === 'promos' && <FoodBundleSelector isCompact />}
                        {activeTab === 'dashboard' && <Overview user={user} onTab={setActiveTab}/>}
                        {activeTab === 'products' && (
                            <div className="max-w-4xl mx-auto space-y-8">
                                {/* Add Product Section */}
                                <div className="bg-white shadow-sm rounded-3xl border border-brand-dark/10 overflow-hidden">
                                    <div className="px-6 sm:px-8 py-5 bg-brand-dark text-white flex items-center justify-between">
                                        <div>
                                            <h3 className="text-lg font-display font-black">Add New Product Listing</h3>
                                            <p className="text-xs text-white/65 font-medium mt-0.5">Publish fresh produce, inputs, or livestock to the marketplace</p>
                                        </div>
                                        <span className="px-3 py-1 rounded-full bg-brand-light text-brand-dark text-[10px] font-black uppercase tracking-wider">
                                            Supplier Catalog
                                        </span>
                                    </div>
                                    <ProductForm onSubmit={handleCreateProduct} />
                                </div>

                                {/* My Products List */}
                                <div className="bg-white shadow-sm rounded-3xl border border-brand-dark/10 overflow-hidden">
                                    <div className="px-6 sm:px-8 py-5 border-b border-brand-dark/8 flex items-center justify-between">
                                        <h3 className="text-lg font-display font-black text-brand-dark">My Active Listings</h3>
                                        <span className="px-3 py-1 rounded-full bg-[#F3F6F3] text-brand-dark text-xs font-bold">
                                            {myProducts.length} Products
                                        </span>
                                    </div>
                                    <ul className="divide-y divide-brand-dark/8">
                                        {myProducts.length > 0 ? myProducts.map((product: any) => (
                                            <li key={product.id} className="px-6 sm:px-8 py-4 flex flex-col gap-3 hover:bg-[#FAF8F5] transition-colors">
                                                <div className="flex flex-wrap items-center justify-between gap-4">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-brand-dark/10 overflow-hidden flex items-center justify-center shrink-0">
                                                            {product.imageUrl ? (
                                                                <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
                                                            ) : (
                                                                <Package className="w-5 h-5 text-brand-dark/40" />
                                                            )}
                                                        </div>
                                                        <div>
                                                            <div className="text-sm font-bold text-brand-dark">{product.name}</div>
                                                            <div className="text-xs text-brand-dark/55 font-medium">
                                                                ₦{Number(product.price).toLocaleString()} / {product.unit} • Stock: {product.stock}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingProduct(editingProduct?.id === product.id ? null : { ...product })}
                                                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F3F6F3] text-xs font-bold text-brand-dark hover:bg-brand-dark hover:text-brand-light transition-colors"
                                                        >
                                                            {editingProduct?.id === product.id ? 'Close' : 'Edit'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteProduct(product.id)}
                                                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-mars/10 text-xs font-bold text-brand-mars hover:bg-brand-mars hover:text-white transition-colors"
                                                        >
                                                            Remove
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedQr(product)}
                                                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F3F6F3] text-xs font-bold text-brand-dark hover:bg-brand-dark hover:text-brand-light transition-colors"
                                                        >
                                                            <QrCode className="w-4 h-4" />
                                                            Product QR
                                                        </button>
                                                    </div>
                                                </div>
                                                {editingProduct?.id === product.id && (
                                                    <form
                                                        onSubmit={(e) => {
                                                            e.preventDefault();
                                                            handleUpdateProduct(product.id, {
                                                                name: editingProduct.name,
                                                                price: editingProduct.price,
                                                                stock: editingProduct.stock,
                                                                unit: editingProduct.unit,
                                                                description: editingProduct.description
                                                            });
                                                        }}
                                                        className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-brand-dark/10"
                                                    >
                                                        <input
                                                            type="text"
                                                            value={editingProduct.name}
                                                            onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                                                            placeholder="Product name"
                                                            className="px-3 py-2 rounded-lg border border-brand-dark/15 text-xs font-semibold"
                                                            required
                                                        />
                                                        <input
                                                            type="number"
                                                            value={editingProduct.price}
                                                            onChange={(e) => setEditingProduct({ ...editingProduct, price: e.target.value })}
                                                            placeholder="Price (₦)"
                                                            className="px-3 py-2 rounded-lg border border-brand-dark/15 text-xs font-semibold"
                                                            required
                                                        />
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={editingProduct.stock}
                                                            onChange={(e) => setEditingProduct({ ...editingProduct, stock: e.target.value })}
                                                            placeholder="Stock"
                                                            className="px-3 py-2 rounded-lg border border-brand-dark/15 text-xs font-semibold"
                                                            required
                                                        />
                                                        <button
                                                            type="submit"
                                                            className="px-4 py-2 bg-brand-dark text-brand-light rounded-lg text-xs font-bold hover:bg-brand-green hover:text-white transition-colors"
                                                        >
                                                            Save Changes
                                                        </button>
                                                    </form>
                                                )}
                                            </li>
                                        )) : (
                                            <li className="px-6 py-10 text-brand-dark/45 text-sm font-medium text-center">No products listed yet.</li>
                                        )}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {activeTab === 'orders' && <OrdersPanel mode="supplier"/>}
                        {activeTab === 'my-orders' && <OrdersPanel/>}
                        {activeTab === 'group-purchases' && <GroupPurchases/>}
                        {activeTab === 'traceability' && <TraceabilityPanel />}
                        {activeTab === 'logistics' && (
                            <div className="space-y-8">
                                {/* Available Tasks */}
                                <div className="bg-white shadow-sm overflow-hidden rounded-3xl border border-brand-dark/10">
                                    <div className="px-6 py-5 border-b border-brand-dark/8 bg-[#FAF8F5]">
                                        <h3 className="text-base font-display font-black text-brand-dark flex items-center gap-2">
                                            <Navigation className="w-4 h-4 text-brand-green" />
                                            Available Pickups
                                        </h3>
                                        <p className="text-xs text-brand-dark/55 mt-0.5 font-medium">Orders marked "Ready for Pickup" by farmers</p>
                                    </div>
                                    <ul className="divide-y divide-brand-dark/8">
                                        {availableTasks.length > 0 ? availableTasks.map((task: any) => (
                                            <li key={task.id} className="px-6 py-5 hover:bg-[#FAF8F5] transition-colors">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-sm font-bold text-brand-dark">Order #{task.id}</p>
                                                        <p className="text-xs text-brand-dark/60 mt-1">
                                                            <span className="font-bold">{task.items.length} items</span> • {task.buyer?.address || task.shippingAddress}
                                                        </p>
                                                    </div>
                                                    <button
                                                        onClick={() => {
                                                            api.request(`/logistics/assign/${task.id}`, {
                                                                method: 'POST',
                                                                headers: { 'Content-Type': 'application/json' },
                                                                body: JSON.stringify({ agentId: user.id })
                                                            }).then(() => fetchLogisticsTasks());
                                                        }}
                                                        className="inline-flex items-center px-4 py-2.5 text-xs font-bold rounded-xl shadow-sm text-brand-light bg-brand-dark hover:bg-brand-green hover:text-white transition-all"
                                                    >
                                                        Assign to Me
                                                    </button>
                                                </div>
                                            </li>
                                        )) : (
                                            <li className="px-6 py-10 text-center">
                                                <div className="mx-auto w-12 h-12 bg-[#FAF8F5] rounded-2xl flex items-center justify-center mb-3 text-brand-dark/35">
                                                    <Navigation className="w-5 h-5" />
                                                </div>
                                                <p className="text-brand-dark/50 text-xs font-medium">No new orders waiting for pickup right now.</p>
                                            </li>
                                        )}
                                    </ul>
                                </div>

                                {/* My Active Tasks */}
                                <div className="bg-white shadow-sm overflow-hidden rounded-3xl border border-brand-dark/10">
                                    <div className="px-6 py-5 border-b border-brand-dark/8">
                                        <h3 className="text-base font-display font-black text-brand-dark flex items-center gap-2">
                                            <CheckCircle className="w-4 h-4 text-brand-green" />
                                            My Deliveries
                                        </h3>
                                    </div>
                                    <ul className="divide-y divide-brand-dark/8">
                                        {orders.length > 0 ? orders.map((task: any) => (
                                            <li key={task.id} className="p-6 bg-[#FAF8F5]/50">
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="font-bold text-brand-dark">Order #{task.id}</span>
                                                    <select
                                                        value={task.status}
                                                        onChange={(e) => {
                                                            api.request(`/logistics/tasks/${task.id}/status`, {
                                                                method: 'PUT',
                                                                headers: { 'Content-Type': 'application/json' },
                                                                body: JSON.stringify({ status: e.target.value })
                                                            }).then(() => fetchLogisticsTasks());
                                                        }}
                                                        className="text-xs font-bold border border-brand-dark/15 rounded-xl px-3 py-1.5 bg-white text-brand-dark"
                                                    >
                                                        <option value="SHIPPED">IN TRANSIT</option>
                                                        <option value="DELIVERED">DELIVERED</option>
                                                    </select>
                                                </div>
                                                <p className="text-xs text-brand-dark/70"><strong>Buyer:</strong> {task.buyer?.name}</p>
                                                <p className="text-xs text-brand-dark/70 mb-3"><strong>Address:</strong> {task.buyer?.address || task.shippingAddress}</p>

                                                <div className="flex gap-2">
                                                    <input
                                                        type="text"
                                                        id={`tracking-note-${task.id}`}
                                                        placeholder="Add delivery note..."
                                                        defaultValue={task.trackingNote || ''}
                                                        className="flex-1 text-xs font-medium border border-brand-dark/15 rounded-xl px-3.5 py-2.5 bg-white"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const el = document.getElementById(`tracking-note-${task.id}`) as HTMLInputElement | null;
                                                            if (!el) return;
                                                            api.request(`/logistics/tasks/${task.id}/status`, {
                                                                method: 'PUT',
                                                                headers: { 'Content-Type': 'application/json' },
                                                                body: JSON.stringify({ trackingNote: el.value })
                                                            }).then((res) => {
                                                                if (res.ok) setStatusMessage(`Saved tracking note for Order #${task.id}.`);
                                                            });
                                                        }}
                                                        className="px-3.5 py-2 bg-brand-dark text-brand-light rounded-xl text-xs font-bold hover:bg-brand-green hover:text-white transition-colors"
                                                    >
                                                        Save Note
                                                    </button>
                                                </div>
                                            </li>
                                        )) : (
                                            <li className="px-6 py-8 text-center text-brand-dark/45 text-xs font-medium">No active deliveries assigned.</li>
                                        )}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {activeTab === 'profile' && (
                            <div className="max-w-4xl mx-auto">
                                <ProfileForm />
                            </div>
                        )}

                        {activeTab === 'admin-stats' && <Overview user={user} onTab={setActiveTab}/>}
                        {activeTab === 'admin-users' && <PeoplePanel currentUserId={user.id}/>}
                        {activeTab === 'admin-orders' && <OrdersPanel mode="admin"/>}
{activeTab === 'admin-delivery-zones' && <DeliveryZonesPanel />}
                        {activeTab === 'admin-categories' && (
                            <div className="max-w-4xl mx-auto space-y-6">
                                <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-brand-dark/10">
                                    <h3 className="text-lg font-display font-black text-brand-dark mb-4">Manage Product Categories</h3>
                                    <form onSubmit={(e) => {
                                        e.preventDefault();
                                        const input = e.currentTarget.elements.namedItem('catName') as HTMLInputElement;
                                        const name = input.value.trim();
                                        if (!name) return;
                                        api.request(`/categories`, {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ name })
                                        }).then(async res => {
                                            const data = await res.json();
                                            if (res.ok && data?.id) {
                                                setAllCategories(prev => [...prev, data]);
                                                input.value = '';
                                                setStatusMessage(`Category "${data.name}" added.`);
                                            } else {
                                                setStatusMessage(data?.error || 'Could not add category.');
                                            }
                                        });
                                    }} className="flex gap-3">
                                        <input name="catName" placeholder="New category name..." className="flex-1 px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm font-semibold text-brand-dark" required />
                                        <button type="submit" className="px-6 py-3.5 bg-brand-dark text-brand-light rounded-xl text-xs font-bold hover:bg-brand-green hover:text-white transition-all">Add Category</button>
                                    </form>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                    {allCategories.map(cat => (
                                        <div key={cat.id} className="bg-white p-5 rounded-2xl border border-brand-dark/8 flex items-center justify-between group shadow-sm">
                                            <span className="font-bold text-sm text-brand-dark">{cat.name}</span>
                                            <button type="button" aria-label={`Delete category ${cat.name}`} onClick={() => {
                                                api.request(`/categories/${cat.id}`, { method: 'DELETE' })
                                                    .then(res => {
                                                        if (res.ok) setAllCategories(prev => prev.filter(c => c.id !== cat.id));
                                                    });
                                            }} className="p-1.5 text-brand-mars hover:bg-brand-mars/10 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-all">
                                                <X size={15} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'admin-recipes' && (
                            <div className="max-w-4xl mx-auto space-y-8">
                                <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-brand-dark/10">
                                    <h3 className="text-xl font-display font-black text-brand-dark mb-6">Add New Platform Recipe</h3>
                                    <form onSubmit={(e) => {
                                        e.preventDefault();
                                        const formData = new FormData(e.currentTarget);
                                        const ingredientsStr = formData.get('ingredients') as string;
                                        const ingredients = ingredientsStr.split('\n').map(line => {
                                            const [name, keyword, qty] = line.split(',');
                                            return { name: name.trim(), productKeyword: keyword?.trim(), quantity: parseInt(qty) };
                                        });

                                        api.request(`/recipes`, {
                                            method: 'POST',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({
                                                title: formData.get('title'),
                                                description: formData.get('description'),
                                                instructions: formData.get('instructions'),
                                                imageUrl: formData.get('imageUrl'),
                                                servings: Number(formData.get('servings')),
                                                mealType: formData.get('mealType'),
                                                ingredients
                                            })
                                        }).then(async res => {
                                            const recipe = await res.json();
                                            if (res.ok && recipe?.id) {
                                                setAllRecipes([recipe, ...allRecipes]);
                                                (e.target as HTMLFormElement).reset();
                                                setStatusMessage('Recipe added to platform.');
                                            } else {
                                                setStatusMessage(recipe?.error || 'Failed to add recipe.');
                                            }
                                        });
                                    }} className="space-y-4">
                                        <input name="title" placeholder="Recipe Title" className="w-full px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm font-semibold" required />
                                        <div className="flex gap-4">
                                            <input name="servings" type="number" min="1" placeholder="Servings (e.g. 4)" className="flex-1 px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm font-semibold" required />
                                            <select name="mealType" className="flex-1 px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm font-semibold" required>
                                                <option value="BREAKFAST">Breakfast</option>
                                                <option value="LUNCH">Lunch</option>
                                                <option value="DINNER">Dinner</option>
                                            </select>
                                        </div>
                                        <textarea name="description" placeholder="Short description..." className="w-full px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm" />
                                        <textarea name="instructions" placeholder="Step by step instructions..." className="w-full px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm" />
                                        <input name="imageUrl" placeholder="Image URL" className="w-full px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm" />

                                        <div className="p-5 bg-[#F3F6F3] rounded-2xl border border-brand-dark/10">
                                            <label className="text-[11px] font-bold text-brand-dark uppercase tracking-wider mb-2 block">Ingredients (Comma separated per line)</label>
                                            <textarea
                                                name="ingredients"
                                                rows={4}
                                                placeholder="Fresh Tomatoes, tomato, 3&#10;Basil Bunch, basil, 1"
                                                className="w-full p-3.5 bg-white rounded-xl border border-brand-dark/12 focus:border-brand-dark focus:outline-none text-xs font-mono"
                                                required
                                            />
                                            <p className="text-[11px] text-brand-dark/55 mt-1.5">Format: Name, Product Keyword, Quantity</p>
                                        </div>
                                        <button type="submit" className="w-full py-4 bg-brand-dark text-brand-light rounded-xl font-bold text-sm hover:bg-brand-green hover:text-white transition-all shadow-md">Publish Platform Recipe</button>
                                    </form>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    {allRecipes.map((r: any) => (
                                        <div key={r.id} className="bg-white p-5 rounded-3xl shadow-sm border border-brand-dark/8">
                                            <img src={r.imageUrl} alt={r.title} className="w-full h-40 object-cover rounded-2xl mb-4" />
                                            <h4 className="font-display font-bold text-brand-dark">{r.title}</h4>
                                            <p className="text-xs text-brand-dark/55 mb-3 line-clamp-2">{r.description}</p>
                                            <div className="flex gap-1.5 flex-wrap">
                                                {r.ingredients?.map((ing: any, i: number) => (
                                                    <span key={i} className="px-2.5 py-1 bg-[#FAF8F5] border border-brand-dark/8 rounded-lg text-[10px] font-semibold text-brand-dark/75">{ing.name}</span>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'admin-settlements' && (
                            <div className="space-y-8">
                                <div className="flex flex-wrap items-center justify-between gap-4">
                                    <h3 className="text-xl font-display font-black text-brand-dark">Settlement Management</h3>
                                    <div className="flex gap-2">
                                        <span className="px-3.5 py-1.5 bg-brand-yellow/25 text-brand-dark rounded-xl text-xs font-bold border border-brand-yellow/40">
                                            {pendingSettlements.length} Pending Farmers
                                        </span>
                                        <span className="px-3.5 py-1.5 bg-brand-light/40 text-brand-dark rounded-xl text-xs font-bold border border-brand-dark/15">
                                            Settlement History Active
                                        </span>
                                    </div>
                                </div>

                                <div className="bg-white shadow-sm rounded-3xl overflow-hidden border border-brand-dark/10">
                                    <div className="px-6 sm:px-8 py-5 border-b border-brand-dark/8 bg-[#FAF8F5]">
                                        <h4 className="text-base font-display font-black text-brand-dark">Pending Payouts</h4>
                                        <p className="text-xs text-brand-dark/55 font-medium mt-0.5">Farmers with delivered items awaiting settlement (10% platform fee deducted)</p>
                                    </div>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left">
                                            <thead>
                                                <tr className="bg-[#FAF8F5]/60 border-b border-brand-dark/8">
                                                    <th className="px-6 sm:px-8 py-3.5 text-[11px] font-bold text-brand-dark/55 uppercase tracking-wider">Farmer</th>
                                                    <th className="px-6 sm:px-8 py-3.5 text-[11px] font-bold text-brand-dark/55 uppercase tracking-wider">Bank Details</th>
                                                    <th className="px-6 sm:px-8 py-3.5 text-[11px] font-bold text-brand-dark/55 uppercase tracking-wider">Gross Sales</th>
                                                    <th className="px-6 sm:px-8 py-3.5 text-[11px] font-bold text-brand-dark/55 uppercase tracking-wider">Net Payable</th>
                                                    <th className="px-6 sm:px-8 py-3.5 text-[11px] font-bold text-brand-dark/55 uppercase tracking-wider">Action</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-brand-dark/8">
                                                {pendingSettlements.map((p: any) => (
                                                    <tr key={p.farmerId} className="hover:bg-[#FAF8F5]/60 transition-colors">
                                                        <td className="px-6 sm:px-8 py-5 font-bold text-sm text-brand-dark">{p.farmerName}</td>
                                                        <td className="px-6 sm:px-8 py-5">
                                                            {p.bankDetails ? (
                                                                <div className="text-xs">
                                                                    <p className="font-bold text-brand-dark">{p.bankDetails.bankName}</p>
                                                                    <p className="text-brand-dark/55">{p.bankDetails.accountNumber}</p>
                                                                </div>
                                                            ) : <span className="text-xs text-brand-mars font-bold">Incomplete</span>}
                                                        </td>
                                                        <td className="px-6 sm:px-8 py-5 font-semibold text-sm text-brand-dark">₦{Number(p.totalAmount).toLocaleString()}</td>
                                                        <td className="px-6 sm:px-8 py-5">
                                                            <span className="text-base font-display font-black text-brand-green">₦{Number(p.netAmount).toLocaleString()}</span>
                                                            <p className="text-[10px] text-brand-dark/45">Commission: ₦{Number(p.commission).toLocaleString()}</p>
                                                        </td>
                                                        <td className="px-6 sm:px-8 py-5">
                                                            <button
                                                                onClick={() => {
                                                                    const reference = `SET-${Date.now()}`;
                                                                    if (!confirm(`Record a settlement of ₦${p.netAmount.toLocaleString()} for ${p.farmerName}? This records the workflow; it does not transfer money.`)) return;

                                                                    api.request(`/settlements`, {
                                                                        method: 'POST',
                                                                        headers: { 'Content-Type': 'application/json' },
                                                                        body: JSON.stringify({
                                                                            farmerId: p.farmerId,
                                                                            itemIds: p.items.map((i: any) => i.id),
                                                                            amount: p.totalAmount,
                                                                            commission: p.commission,
                                                                            netAmount: p.netAmount,
                                                                            reference
                                                                        })
                                                                    }).then(async response => {
                                                                        if (!response.ok) throw new Error('The settlement record was not saved.');
                                                                        setStatusMessage('Settlement record created.');
                                                                        setLegacyRevision(v => v + 1);
                                                                    }).catch(error => setStatusMessage(error.message));
                                                                }}
                                                                className="px-4 py-2.5 bg-brand-dark text-brand-light rounded-xl font-bold text-xs hover:bg-brand-green hover:text-white transition-all shadow-sm"
                                                            >
                                                                Record Settlement
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                                {pendingSettlements.length === 0 && (
                                                    <tr>
                                                        <td colSpan={5} className="px-8 py-10 text-center text-brand-dark/45 text-xs font-medium">No pending payouts at this time.</td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>

                                <div className="bg-white shadow-sm rounded-3xl border border-brand-dark/10 overflow-hidden">
                                    <div className="px-6 sm:px-8 py-5 border-b border-brand-dark/8">
                                        <h4 className="text-base font-display font-black text-brand-dark">Settlement Record History</h4>
                                    </div>
                                    <div className="divide-y divide-brand-dark/8">
                                        {allSettlements.map((s: any) => (
                                            <div key={s.id} className="p-6 flex items-center justify-between hover:bg-[#FAF8F5] transition-colors">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm ${s.status === 'COMPLETED' ? 'bg-brand-light/40 text-brand-dark' : 'bg-[#F3F6F3] text-brand-dark'}`}>
                                                        S
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-sm text-brand-dark">{s.farmer?.name || 'Unknown'}</p>
                                                        <p className="text-[10px] text-brand-dark/45 font-bold uppercase tracking-wider">{s.reference || 'No Reference'}</p>
                                                    </div>
                                                </div>
                                                <div className="text-center px-4">
                                                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${s.status === 'COMPLETED' ? 'bg-brand-light/40 text-brand-dark' : 'bg-brand-yellow/25 text-brand-dark'}`}>
                                                        {s.status}
                                                    </span>
                                                    <p className="text-[10px] text-brand-dark/45 mt-1">{new Date(s.createdAt).toLocaleDateString()}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-base font-display font-black text-brand-dark">₦{Number(s.netAmount).toLocaleString()}</p>
                                                    {s.status !== 'COMPLETED' && (
                                                        <button
                                                            onClick={() => {
                                                                api.request(`/settlements/${s.id}/status`, {
                                                                    method: 'PATCH',
                                                                    headers: { 'Content-Type': 'application/json' },
                                                                    body: JSON.stringify({ status: 'COMPLETED', settlementDate: new Date() })
                                                                }).then(async response => {
                                                                    if (!response.ok) throw new Error('The payment record was not updated.');
                                                                    setStatusMessage('Payment recorded as completed.');
                                                                    setLegacyRevision(v => v + 1);
                                                                }).catch(error => setStatusMessage(error.message));
                                                            }}
                                                            className="text-[10px] font-bold text-brand-green uppercase hover:underline"
                                                        >
                                                            Record as Paid
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'settlements' && (
                            <div className="space-y-8">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xl font-display font-black text-brand-dark">Financial Overview</h3>
                                    <span className="px-3.5 py-1.5 bg-brand-light/40 text-brand-dark rounded-xl text-xs font-bold border border-brand-dark/15">
                                        Active Payout Account
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-brand-dark/8">
                                        <p className="text-[11px] font-bold text-brand-dark/50 uppercase tracking-wider mb-1">Total Earned (Net)</p>
                                        <h4 className="text-3xl font-display font-black text-brand-dark">₦{allSettlements.filter(s => s.farmerId === user.id).reduce((acc, s) => acc + Number(s.netAmount), 0).toLocaleString()}</h4>
                                    </div>
                                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-brand-dark/8">
                                        <p className="text-[11px] font-bold text-brand-dark/50 uppercase tracking-wider mb-1">Platform Fees Paid</p>
                                        <h4 className="text-3xl font-display font-black text-brand-mars">₦{allSettlements.filter(s => s.farmerId === user.id).reduce((acc, s) => acc + Number(s.commission), 0).toLocaleString()}</h4>
                                    </div>
                                </div>

                                <div className="bg-white shadow-sm rounded-3xl border border-brand-dark/10 overflow-hidden">
                                    <div className="px-6 sm:px-8 py-5 border-b border-brand-dark/8">
                                        <h4 className="text-base font-display font-black text-brand-dark">Payout History</h4>
                                    </div>
                                    <div className="divide-y divide-brand-dark/8">
                                        {allSettlements.filter(s => s.farmerId === user.id).length > 0 ? allSettlements.filter(s => s.farmerId === user.id).map((s: any) => (
                                            <div key={s.id} className="p-6 sm:p-8 flex items-center justify-between hover:bg-[#FAF8F5] transition-colors">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg ${s.status === 'COMPLETED' ? 'bg-brand-light/40 text-brand-dark' : 'bg-[#F3F6F3] text-brand-dark'}`}>
                                                        ₦
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-brand-dark flex items-center gap-2">
                                                            Payout #{s.id}
                                                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${s.status === 'COMPLETED' ? 'bg-brand-light/50 text-brand-dark' : 'bg-brand-yellow/30 text-brand-dark'}`}>
                                                                {s.status}
                                                            </span>
                                                        </p>
                                                        <p className="text-[10px] text-brand-dark/45 font-bold uppercase tracking-wider mt-1">Ref: {s.reference}</p>
                                                        <p className="text-xs text-brand-dark/55 font-medium mt-0.5">Issued {new Date(s.createdAt).toLocaleDateString()}</p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-xl font-display font-black text-brand-dark">₦{Number(s.netAmount).toLocaleString()}</p>
                                                    <div className="flex items-center justify-end gap-2 mt-1">
                                                        <span className="text-[11px] text-brand-dark/50 font-medium">Gross: ₦{Number(s.amount).toLocaleString()}</span>
                                                        <span className="text-[11px] text-brand-mars font-bold">Fee: -10%</span>
                                                    </div>
                                                </div>
                                            </div>
                                        )) : (
                                            <div className="p-16 text-center">
                                                <div className="w-14 h-14 bg-[#FAF8F5] rounded-2xl flex items-center justify-center mx-auto mb-3 text-brand-dark/30">
                                                    <Navigation size={24} />
                                                </div>
                                                <p className="text-xs font-bold text-brand-dark/50 uppercase tracking-wider">No payout history found.</p>
                                                <p className="text-xs text-brand-dark/45 mt-1">Your earnings will appear here once orders are delivered.</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'group-deals' && (
                            <div className="space-y-8">
                                <div>
                                    <h3 className="text-2xl font-display font-black text-brand-dark tracking-tight">Group Deal Hub</h3>
                                    <p className="text-xs sm:text-sm text-brand-dark/55 font-medium">Create and manage collective selling campaigns</p>
                                </div>

                                {/* Seasonal Panel Toggle */}
                                <div className={`flex flex-wrap items-center justify-between gap-4 p-6 rounded-3xl border ${panelEnabled ? 'bg-brand-dark text-white border-brand-dark' : 'bg-white text-brand-dark border-brand-dark/12'} transition-all`}>
                                    <div className="flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg ${panelEnabled ? 'bg-brand-light text-brand-dark' : 'bg-[#F3F6F3] text-brand-dark'}`}>
                                            <Users size={22} />
                                        </div>
                                        <div>
                                            <p className="font-display font-bold text-base">Floating Group Buy Panel</p>
                                            <p className={`text-xs font-medium ${panelEnabled ? 'text-white/70' : 'text-brand-dark/55'}`}>
                                                {panelEnabled ? 'Currently visible on the landing page' : 'Hidden — enable to show seasonal group buy deals'}
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => {
                                            const newState = !panelEnabled;
                                            api.patch('/group-deals/panel-enabled', { enabled: newState })
                                                .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Panel setting was not saved.'); return data; })
                                                .then(data => setPanelEnabled(data.enabled)).catch(error => alert(error.message));
                                        }}
                                        className={`px-5 py-3 rounded-xl font-bold text-xs transition-all ${panelEnabled
                                            ? 'bg-brand-mars text-white hover:bg-brand-mars/90'
                                            : 'bg-brand-dark text-brand-light hover:bg-brand-green hover:text-white'
                                            }`}
                                    >
                                        {panelEnabled ? 'Disable Panel' : 'Enable Panel'}
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-brand-dark/10">
                                        <h4 className="text-xs font-bold text-brand-dark/55 mb-6 uppercase tracking-widest">Setup Active Deal</h4>
                                        <form className="space-y-4" onSubmit={(e: any) => {
                                            e.preventDefault();
                                            const formData = new FormData(e.target);
                                            const dealData = Object.fromEntries(formData.entries());
                                            api.request(`/group-deals`, {
                                                method: 'POST',
                                                headers: { 'Content-Type': 'application/json' },
                                                body: JSON.stringify({
                                                    ...dealData,
                                                    farmerId: user.id,
                                                    originalPrice: Number(dealData.originalPrice),
                                                    discountPrice: Number(dealData.discountPrice),
                                                    minParticipants: Number(dealData.minParticipants),
                                                    durationHours: Number(dealData.durationHours)
                                                })
                                            }).then(res => {
                                                if (res.ok) {
                                                    setStatusMessage('Group Deal launched successfully!');
                                                    (e.target as HTMLFormElement).reset();
                                                    setLegacyRevision(v => v + 1);
                                                } else {
                                                    setStatusMessage('Failed to launch deal.');
                                                }
                                            });
                                        }}>
                                            <div className="space-y-1.5">
                                                <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Target Product</label>
                                                <select name="productId" className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold outline-none" required>
                                                    <option value="">Select a product...</option>
                                                    {myProducts.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                                                </select>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Title</label>
                                                    <input name="title" type="text" placeholder="e.g. Weekend Tomato Sale" className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold outline-none" required />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Duration (Hours)</label>
                                                    <input name="durationHours" type="number" placeholder="24" className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold outline-none" required />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-3 gap-3">
                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Normal Price</label>
                                                    <input name="originalPrice" type="number" placeholder="1500" className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold outline-none" required />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Deal Price</label>
                                                    <input name="discountPrice" type="number" placeholder="1000" className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold outline-none" required />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Min People</label>
                                                    <input name="minParticipants" type="number" placeholder="5" className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold outline-none" required />
                                                </div>
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Description</label>
                                                <textarea name="description" placeholder="Short pitch for the deal..." className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-medium outline-none h-28 resize-none" required />
                                            </div>
                                            <button type="submit" className="w-full py-4 bg-brand-dark text-brand-light rounded-xl font-bold uppercase tracking-wider text-xs hover:bg-brand-green hover:text-white transition-all shadow-md">
                                                Launch Campaign
                                            </button>
                                        </form>
                                    </div>

                                    <div className="space-y-4">
                                        <h4 className="text-xs font-bold text-brand-dark/55 px-1 uppercase tracking-widest">Active Campaigns</h4>
                                        <div className="bg-brand-dark p-6 sm:p-8 rounded-3xl text-white shadow-lg relative overflow-hidden">
                                            <div className="space-y-4 relative z-10">
                                                {allDeals.map(d => (
                                                    <div key={d.id} className="p-5 bg-white/5 border border-white/10 rounded-2xl">
                                                        <div className="flex justify-between items-start mb-3">
                                                            <div>
                                                                <p className="font-display font-bold text-base">{d.title}</p>
                                                                <p className="text-[10px] text-white/50 uppercase tracking-widest">Farmer: {d.product?.farmer?.name || 'Unknown'}</p>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="px-2 py-0.5 bg-brand-light text-brand-dark text-[9px] font-bold rounded uppercase">Live</span>
                                                                <button
                                                                    onClick={() => {
                                                                        api.request(`/group-deals/${d.id}/deactivate`, { method: 'PATCH' })
                                                                            .then(() => {
                                                                                setStatusMessage('Group deal deactivated.');
                                                                                setLegacyRevision(v => v + 1);
                                                                            });
                                                                    }}
                                                                    className="px-2.5 py-0.5 bg-brand-mars/20 text-brand-mars hover:bg-brand-mars hover:text-white transition-all text-[9px] font-bold rounded uppercase"
                                                                >
                                                                    Deactivate
                                                                </button>
                                                            </div>
                                                        </div>
                                                        <div className="flex justify-between items-end">
                                                            <div>
                                                                <p className="text-[10px] text-white/45 font-bold uppercase">Members</p>
                                                                <p className="text-lg font-display font-black text-brand-light">{d.groups?.[0]?.members?.length || 0} / {d.minParticipants}</p>
                                                            </div>
                                                            <div className="text-right">
                                                                <p className="text-[10px] text-white/45 font-bold uppercase">Status</p>
                                                                <p className="text-xs font-bold text-brand-yellow">Active</p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                                {allDeals.length === 0 && (
                                                    <div className="py-16 text-center opacity-40">
                                                        <Users className="mx-auto mb-3" size={36} />
                                                        <p className="text-xs font-bold">No deals live yet.</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'admin-bundles' && (
                            <div className="max-w-4xl mx-auto space-y-8">
                                <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-brand-dark/10">
                                    <h3 className="text-xl font-display font-black text-brand-dark mb-6">Create New Promotion Bundle</h3>
                                    <form onSubmit={async (e) => {
                                        e.preventDefault();
                                        try {
                                            let itemsArray = [];
                                            try { itemsArray = JSON.parse(bundleForm.items); } catch (err) { alert('Items must be valid JSON array.'); return; }
                                            const res = await api.request(`/bundles`, {
                                                method: 'POST',
                                                headers: { 'Content-Type': 'application/json' },
                                                body: JSON.stringify({ ...bundleForm, items: itemsArray })
                                            });
                                            if (res.ok) {
                                                const newBundle = await res.json();
                                                setAllBundles([...allBundles, newBundle]);
                                                setBundleForm({ name: '', familySize: '', price: '', savings: '', color: 'from-blue-500 to-indigo-600', badge: '', imageUrl: '', items: '[]' });
                                                alert("Bundle created successfully!");
                                            } else alert('Failed to create bundle');
                                        } catch (e) { console.error(e); }
                                    }} className="space-y-4">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <input placeholder="Bundle Name (e.g. Student Pack)" value={bundleForm.name} onChange={e => setBundleForm({ ...bundleForm, name: e.target.value })} className="px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm font-semibold" required />
                                            <input placeholder="Family Size (e.g. 1-2 Persons)" value={bundleForm.familySize} onChange={e => setBundleForm({ ...bundleForm, familySize: e.target.value })} className="px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm font-semibold" required />
                                            <input type="number" placeholder="Price (₦)" value={bundleForm.price} onChange={e => setBundleForm({ ...bundleForm, price: e.target.value })} className="px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm font-semibold" required />
                                            <input placeholder="Savings Text (e.g. Save 15%)" value={bundleForm.savings} onChange={e => setBundleForm({ ...bundleForm, savings: e.target.value })} className="px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm font-semibold" />
                                            <input placeholder="Badge Class (e.g. bg-brand-yellow text-white)" value={bundleForm.badge} onChange={e => setBundleForm({ ...bundleForm, badge: e.target.value })} className="px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm font-semibold" />
                                            <select value={bundleForm.color} onChange={e => setBundleForm({ ...bundleForm, color: e.target.value })} className="px-4 py-3.5 bg-[#FAF8F5] rounded-xl border border-brand-dark/15 focus:bg-white focus:border-brand-dark focus:outline-none text-sm font-semibold" required>
                                                <option value="from-blue-500 to-indigo-600">Blue-Indigo Gradient</option>
                                                <option value="from-emerald-400 to-green-600">Emerald-Green Gradient</option>
                                                <option value="from-orange-400 to-red-500">Orange-Red Gradient</option>
                                                <option value="from-purple-500 to-pink-500">Purple-Pink Gradient</option>
                                            </select>
                                        </div>
                                        <div className="p-5 bg-[#F3F6F3] rounded-2xl border border-brand-dark/10">
                                            <label className="text-[11px] font-bold text-brand-dark uppercase tracking-wider mb-3 block">Select Products for Bundle</label>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-48 overflow-y-auto pr-1">
                                                {myProducts.map(p => {
                                                    const currentArray = (() => { try { return JSON.parse(bundleForm.items || '[]'); } catch (e) { return []; } })();
                                                    const isSelected = currentArray.includes(p.name);
                                                    return (
                                                        <label key={p.id} className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition-colors ${isSelected ? 'bg-brand-dark text-white border-brand-dark' : 'bg-white border-brand-dark/12 text-brand-dark hover:border-brand-dark/40'}`}>
                                                            <input type="checkbox" className="hidden"
                                                                checked={isSelected}
                                                                onChange={(e) => {
                                                                    let currentItems = [];
                                                                    try { currentItems = JSON.parse(bundleForm.items || '[]'); } catch (e) { }
                                                                    if (e.target.checked) {
                                                                        currentItems.push(p.name);
                                                                    } else {
                                                                        currentItems = currentItems.filter((i: any) => i !== p.name);
                                                                    }
                                                                    setBundleForm({ ...bundleForm, items: JSON.stringify(currentItems) });
                                                                }}
                                                            />
                                                            <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${isSelected ? 'bg-brand-light border-brand-light text-brand-dark' : 'border-brand-dark/25'}`}>
                                                                {isSelected && <Check size={12} strokeWidth={3} />}
                                                            </div>
                                                            <span className="text-[11px] font-semibold truncate">{p.name}</span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                        <button type="submit" className="w-full py-4 bg-brand-dark text-brand-light rounded-xl font-bold uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all shadow-md text-xs">Create Platform Bundle</button>
                                    </form>
                                </div>

                                <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-brand-dark/10">
                                    <h3 className="text-xl font-display font-black text-brand-dark mb-6">Active Bundles</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {allBundles.map(bundle => (
                                            <div key={bundle.id} className="p-5 bg-[#FAF8F5] border border-brand-dark/10 rounded-2xl flex flex-col justify-between items-start gap-4 relative group">
                                                <button onClick={async () => {
                                                    if (!confirm('Delete this bundle?')) return;
                                                    const res = await api.request(`/bundles/${bundle.id}`, { method: 'DELETE' });
                                                    if (res.ok) setAllBundles(allBundles.filter(b => b.id !== bundle.id));
                                                }} className="absolute top-4 right-4 p-1.5 bg-brand-mars/10 text-brand-mars rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-brand-mars hover:text-white z-10">
                                                    <X size={14} />
                                                </button>
                                                <div className="flex gap-3.5 items-center w-full pr-8">
                                                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-brand-light bg-brand-dark shrink-0">
                                                        <Package size={20} />
                                                    </div>
                                                    <div className="truncate w-full">
                                                        <p className="font-display font-bold text-brand-dark text-base truncate">{bundle.name}</p>
                                                        <p className="text-[10px] text-brand-dark/50 uppercase tracking-wider font-bold truncate">{bundle.familySize}</p>
                                                    </div>
                                                </div>
                                                <div className="flex justify-between w-full items-center pt-3 border-t border-brand-dark/8">
                                                    <p className="text-xl font-display font-black text-brand-dark">₦{bundle.price}</p>
                                                    <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-brand-light/50 text-brand-dark">{bundle.savings}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    {allBundles.length === 0 && (
                                        <div className="text-center py-10 text-brand-dark/40">
                                            <Package className="mx-auto mb-2" size={36} />
                                            <p className="text-xs font-bold uppercase tracking-widest">No active bundles</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {activeTab === 'admin-farmer-requests' && (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-xl font-display font-black text-brand-dark">Farmer Onboarding</h3>
                                        <p className="text-xs font-medium text-brand-dark/55 mt-0.5">Vet new supplier partnership applications</p>
                                    </div>
                                    <span className="px-3.5 py-1.5 bg-brand-light/40 text-brand-dark rounded-full text-xs font-bold border border-brand-dark/15">
                                        {pendingApplications.length} Pending
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 gap-5">
                                    {pendingApplications.map((app: any) => (
                                        <motion.div
                                            key={app.id}
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="bg-white rounded-3xl border border-brand-dark/10 shadow-sm overflow-hidden flex flex-col md:flex-row"
                                        >
                                            <div className="p-6 sm:p-8 md:w-1/3 bg-[#FAF8F5] border-b md:border-b-0 md:border-r border-brand-dark/8">
                                                <div className="flex items-center gap-3.5 mb-5">
                                                    <div className="w-14 h-14 bg-brand-light/50 rounded-2xl flex items-center justify-center text-brand-dark font-display font-black text-xl">
                                                        {app.name[0]}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-brand-dark">{app.name}</h4>
                                                        <p className="text-xs text-brand-dark/55 mt-0.5">{app.email}</p>
                                                        <p className="text-[10px] text-brand-dark font-bold uppercase mt-1.5 px-2 py-0.5 bg-brand-light/40 rounded inline-block">Current: {app.role}</p>
                                                    </div>
                                                </div>
                                                <div className="space-y-2.5">
                                                    <div className="flex items-center gap-2 text-brand-dark/65 text-xs font-semibold">
                                                        <MapPin size={14} className="text-brand-green" />
                                                        {app.profile?.location || 'Location missing'}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-brand-dark/65 text-xs font-semibold">
                                                        <Clock size={14} className="text-brand-dark/45" />
                                                        Joined {new Date(app.createdAt).toLocaleDateString()}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-3">
                                                        <Sprout size={16} className="text-brand-green" />
                                                        <h5 className="text-xs font-bold text-brand-dark uppercase tracking-widest">Farm Details</h5>
                                                    </div>
                                                    <div className="bg-[#F3F6F3] p-5 rounded-2xl border border-brand-dark/8 mb-5">
                                                        <p className="text-base font-display font-bold text-brand-dark mb-1">"{app.profile?.farmName || 'Unnamed Farm'}"</p>
                                                        <p className="text-xs text-brand-dark/70 leading-relaxed font-medium italic">
                                                            {app.profile?.bio || 'No bio provided for this application.'}
                                                        </p>
                                                    </div>

                                                    <div className="grid grid-cols-2 gap-3 mb-6">
                                                        <div className="px-4 py-3 bg-[#FAF8F5] rounded-xl border border-brand-dark/8">
                                                            <p className="text-[10px] font-bold text-brand-dark/45 uppercase tracking-wider">Bank</p>
                                                            <p className="text-xs font-bold text-brand-dark mt-0.5">{app.profile?.bankName || 'N/A'}</p>
                                                        </div>
                                                        <div className="px-4 py-3 bg-[#FAF8F5] rounded-xl border border-brand-dark/8">
                                                            <p className="text-[10px] font-bold text-brand-dark/45 uppercase tracking-wider">Account</p>
                                                            <p className="text-xs font-bold text-brand-dark mt-0.5">{app.profile?.accountNumber || 'N/A'}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <button
                                                        onClick={() => {
                                                            if (confirm(`Approve ${app.name} as a Farmer?`)) {
                                                                api.post(`/admin/applications/${app.id}/approve`, {})
                                                                    .then(async response => {
                                                                        if (!response.ok) { const body = await response.json(); throw new Error(body.error || 'Application update failed.'); }
                                                                        setPendingApplications(prev => prev.filter(a => a.id !== app.id));
                                                                        alert('Supplier approved.');
                                                                    }).catch(error => alert(error.message));
                                                            }
                                                        }}
                                                        className="flex-1 py-3.5 bg-brand-dark text-brand-light rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all shadow-sm"
                                                    >
                                                        Approve Partner
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            if (confirm(`Reject application for ${app.name}?`)) {
                                                                api.post(`/admin/applications/${app.id}/reject`, {})
                                                                    .then(async response => {
                                                                        if (!response.ok) { const body = await response.json(); throw new Error(body.error || 'Application update failed.'); }
                                                                        setPendingApplications(prev => prev.filter(a => a.id !== app.id));
                                                                        alert('Application rejected.');
                                                                    }).catch(error => alert(error.message));
                                                            }
                                                        }}
                                                        className="px-6 py-3.5 bg-brand-mars/10 text-brand-mars rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-brand-mars hover:text-white transition-all"
                                                    >
                                                        Reject
                                                    </button>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}

                                    {pendingApplications.length === 0 && (
                                        <div className="py-16 text-center bg-white rounded-3xl border border-brand-dark/10">
                                            <div className="w-14 h-14 bg-[#FAF8F5] rounded-2xl flex items-center justify-center mx-auto mb-3 text-brand-dark/30">
                                                <CheckCircle size={28} />
                                            </div>
                                            <p className="text-xs font-bold text-brand-dark uppercase tracking-widest">All caught up!</p>
                                            <p className="text-xs font-medium text-brand-dark/55 mt-1">No pending farmer applications at the moment.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

        </WorkspaceShell>
    );
}
