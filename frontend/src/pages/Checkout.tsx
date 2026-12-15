import ProductImage from '../components/ProductImage';
import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { MapPin, CreditCard, Truck, CheckCircle, ShoppingBag, ArrowLeft, ShieldCheck, ChevronDown } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { api } from '../api';
import DeliveryChoice, { earliestDay, deliveryDayLabel, type Availability } from '../components/DeliveryChoice';
import { useWorkspaceData } from '../components/workspace/data';

export interface DeliveryZone { id: number; name: string; state: string; fee: number; }
export interface DeliveryZonesData { zones: DeliveryZone[]; freeDeliveryThreshold: number | null; }
export interface CheckoutPreviewData { items: {productId:number;quantity:number;product?:any}[]; subtotal:number; availability:Availability; deliveryZones?: DeliveryZonesData; }
export default function Checkout({ previewData }: { previewData?:CheckoutPreviewData }) {
    const preview=!!previewData;
    const cart=useCart();
    const items=previewData?previewData.items:cart.items;
    const cartTotal=previewData?previewData.subtotal:cart.cartTotal;
    const { clearCart }=cart;
    const { user } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error,setError]=useState('');
    const [createdOrder,setCreatedOrder]=useState<{id:number;totalAmount:number|string}|null>(null);
    const [deliveryPreference,setDeliveryPreference]=useState('TOGETHER');
    const [preferredDate,setPreferredDate]=useState('');
    const [summaryOpen,setSummaryOpen]=useState(false);
    const [zoneChoice,setZoneChoice]=useState('');
    const [autoState,setAutoState]=useState('');
    const availability=useWorkspaceData<Availability>(`/fulfilment/availability?productIds=${encodeURIComponent(items.map(item=>item.productId).join(','))}`,previewData?.availability);
    const zonesState=useWorkspaceData<DeliveryZonesData>('/fulfilment/delivery-zones',previewData?.deliveryZones);
    const minimum=earliestDay(availability.data,deliveryPreference);
    useEffect(()=>{if(preferredDate && minimum && preferredDate<minimum)setPreferredDate('');},[minimum,preferredDate]);
    useEffect(()=>{if(!preview && items.length===0)navigate('/cart',{replace:true});},[items.length,navigate,preview]);
    const [formData, setFormData] = useState({ address: '', city: '', state: '', zip: '', paymentMethod: 'card' });
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        if (e.target.name === 'state') setAutoState('');
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };
    const zones=zonesState.data?.zones || [];
    const selectedZone=zones.find(z=>String(z.id)===zoneChoice) || null;
    const handleZoneChange=(value:string)=>{
        setZoneChoice(value);
        const zone=zones.find(z=>String(z.id)===value);
        if (zone && (!formData.state.trim() || formData.state === autoState)) {
            setFormData(prev=>({...prev, state: zone.state}));
            setAutoState(zone.state);
        }
    };
    const trips=(()=>{
        if (deliveryPreference!=='SPLIT' || !availability.data) return 1;
        const { today, products }=availability.data;
        const dates=products.map(p=>{
            const ready=p.availableFrom?.slice(0,10);
            return ready && ready>today ? ready : today;
        });
        return Math.max(1, new Set(dates).size);
    })();
    const freeThreshold=zonesState.data?.freeDeliveryThreshold ?? null;
    const freeUnlocked=freeThreshold !== null && cartTotal >= freeThreshold;
    const deliveryFee=selectedZone ? (freeUnlocked ? 0 : Math.round(selectedZone.fee * trips)) : null;
    const grandTotal=cartTotal + (deliveryFee ?? 0);
    const amountToFree=freeThreshold !== null && !freeUnlocked ? Math.max(0, freeThreshold - cartTotal) : null;
    const freeProgressPct=freeThreshold && freeThreshold > 0 ? Math.min(100, Math.round((cartTotal / freeThreshold) * 100)) : 0;
    const addressStepDone=Boolean(selectedZone && formData.address.trim() && formData.city.trim() && formData.state.trim());
    const planStepDone=Boolean(preferredDate && availability.data && !availability.error);
    const paymentStepDone=Boolean(formData.paymentMethod);
    const handlePlaceOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        if(preview)return;
        if(!user){navigate('/login');return;}
        if(!selectedZone){setError(zoneChoice==='outside'?'We do not deliver to your area yet.':'Choose a delivery zone.');return;}
        if(!preferredDate || !availability.data || availability.error){setError('Review product availability and choose your preferred delivery day.');return;}
        setLoading(true);setError('');
        let waitingForPayment=false;
        try {
            let order=createdOrder;
            if(!order){
                const response=await api.post('/orders',{items:items.map(item=>({productId:item.productId,quantity:item.quantity})),shippingAddress:`${formData.address}, ${formData.city}, ${formData.state}`,paymentMethod:formData.paymentMethod,deliveryDate:preferredDate,deliveryPreference,deliveryZoneId:selectedZone.id});
                const body=await response.json();
                if(!response.ok)throw new Error(body.error||'Your order could not be placed.');
                order=body;setCreatedOrder(body);
            }
            if(!order)throw new Error('Your order could not be loaded.');
            if(formData.paymentMethod==='card'){
                const payRes=await api.post('/payments/initialize',{orderId:order.id,email:user.email,amount:Number(order.totalAmount)});
                const payData=await payRes.json();
                if(!payRes.ok)throw new Error(payData.error||'Your order was saved, but payment could not start. Retry payment or review My orders.');
                const savedOrder=order;
                const publicKey=(import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '').trim();
                const canUsePopup=Boolean(publicKey && !publicKey.includes('your_real_public_key') && (window as any).PaystackPop);
                if(canUsePopup){
                    const handler=(window as any).PaystackPop.setup({key:publicKey,email:user.email,amount:Math.round(Number(order.totalAmount)*100),ref:payData.reference,
                        callback:async(payment:any)=>{try{const verifyRes=await api.post('/payments/verify',{reference:payment.reference,orderId:savedOrder.id});const body=await verifyRes.json();if(!verifyRes.ok)throw new Error(body.error||'Payment could not be confirmed. Review My orders before retrying.');clearCart();navigate('/orders');}catch(err){setError(err instanceof Error?err.message:'Payment could not be confirmed.');}finally{setLoading(false);}},
                        onClose:()=>{setError('Your order is saved, but payment is unfinished. Retry payment or review My orders.');setLoading(false);}
                    });
                    handler.openIframe();waitingForPayment=true;return;
                }
                if(payData.authorization_url){
                    waitingForPayment=true;
                    window.location.assign(payData.authorization_url);
                    return;
                }
                throw new Error('Card payment could not be started. Retry payment or review My orders.');
            }
            clearCart();navigate('/orders');
        }catch(err){setError(err instanceof Error?err.message:'Your order could not be placed. Please retry.');}
        finally{if(!waitingForPayment)setLoading(false);}
    };
    if(!preview && items.length===0)return null;

    const ctaDisabled=preview || loading || availability.loading || !!availability.error || !preferredDate || !selectedZone;
    const ctaLabel=loading?'Processing order…':preview?'Preview · ordering disabled':createdOrder?'Retry payment':'Confirm & place order';
    const needsAttention=!preview && !loading && (!!availability.error || !preferredDate || !selectedZone);
    const preferredLabel=preferredDate?deliveryDayLabel(preferredDate):'Choose your preferred day';
    const naira=(value:number)=>`₦${value.toLocaleString()}`;
    const deliveryLabel=!selectedZone
        ? (zoneChoice==='outside'?'Outside coverage':'Select zone')
        : freeUnlocked
            ? 'Free'
            : trips > 1
                ? `${naira(deliveryFee!)} (${trips} trips)`
                : naira(deliveryFee!);
    const mobileDeliveryHint=!selectedZone
        ? (zoneChoice==='outside'?'Outside coverage':'Select zone')
        : freeUnlocked
            ? 'Free delivery'
            : `Incl. ${naira(deliveryFee!)} delivery`;
    const inputClass='w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-base sm:text-sm font-semibold text-brand-dark focus:bg-white focus:border-brand-green outline-none transition-all';
    const labelClass='block text-xs font-extrabold text-brand-dark/70 mb-1.5 uppercase tracking-wider';
    const cardClass='bg-white p-5 sm:p-8 rounded-3xl border border-brand-dark/10 shadow-xs';

    const itemList=(tone:'dark'|'light')=>(
        <ul className="space-y-4">
            {items.map(item=>(
                <li key={item.productId} className="flex items-center gap-3.5">
                    <div className={`flex-shrink-0 w-14 h-14 rounded-xl overflow-hidden border ${tone==='dark'?'bg-white/10 border-white/10':'bg-[#FAF8F5] border-brand-dark/10'}`}>
                        <ProductImage src={item.product?.imageUrl} alt={item.product?.name} className="w-full h-full object-cover"/>
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start gap-2">
                            <h3 className={`font-bold text-sm truncate ${tone==='dark'?'text-white':'text-brand-dark'}`}>{item.product?.name}</h3>
                            <p className={`font-extrabold text-sm shrink-0 ${tone==='dark'?'text-brand-light':'text-brand-dark'}`}>{naira(Number(item.product?.price)*item.quantity)}</p>
                        </div>
                        <p className={`text-xs mt-0.5 ${tone==='dark'?'text-white/55':'text-brand-dark/55'}`}>Qty: {item.quantity} × {naira(Number(item.product?.price))}</p>
                    </div>
                </li>
            ))}
        </ul>
    );

    const sectionHeader=(step:string,Icon:typeof MapPin,iconBg:string,title:string,subtitle:string)=>(
        <div className="flex items-center gap-3 mb-5 sm:mb-6 pb-4 border-b border-brand-dark/[0.08]">
            <div className={`w-10 h-10 shrink-0 ${iconBg} rounded-xl text-brand-dark flex items-center justify-center border border-brand-dark/10`}><Icon size={20}/></div>
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-dark/[0.06] text-brand-dark/70">{step}</span>
                    <h2 className="text-lg sm:text-xl font-extrabold text-brand-dark truncate">{title}</h2>
                </div>
                <p className="text-xs text-brand-dark/55 mt-0.5">{subtitle}</p>
            </div>
        </div>
    );

    const checkoutSteps=[
        {num:'1',label:'Delivery Area',done:addressStepDone},
        {num:'2',label:'Delivery Plan',done:planStepDone},
        {num:'3',label:'Payment',done:paymentStepDone},
    ];

    const paymentOptions=[
        {value:'card',title:'Card / Bank Transfer',text:'Pay for your items via Paystack',icon:CreditCard},
        {value:'cod',title:'Pay on Delivery',text:'Cash or transfer upon arrival',icon:Truck},
    ];

    return (
        <div className="min-h-screen bg-[#FAF8F5] font-sans flex flex-col">
            <Navbar />
            {preview && <div className="checkout-preview-note">Checkout design preview · Sample items · Placing an order is disabled</div>}
            <main className="brand-commerce-main flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
                {/* Page Header & Progress */}
                <div className="mb-6 sm:mb-8">
                    <button
                        type="button"
                        onClick={() => navigate('/cart')}
                        className="inline-flex items-center gap-1.5 -ml-2 px-2 py-2.5 text-xs font-bold text-brand-dark/60 hover:text-brand-dark transition-colors cursor-pointer"
                    >
                        <ArrowLeft size={14} />
                        <span>Back to Basket</span>
                    </button>
                    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mt-1">
                        <div>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-dark/[0.06] border border-brand-dark/10 text-[11px] font-extrabold uppercase tracking-wider text-brand-green">
                                <ShieldCheck size={12} />
                                <span>Secure Checkout · Fulfilled by Farmmerce</span>
                            </span>
                            <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark tracking-tight mt-2">Checkout</h1>
                        </div>
                        <div className="grid grid-cols-3 gap-2 sm:gap-2.5 w-full md:w-auto">
                            {checkoutSteps.map(step=>(
                                <div
                                    key={step.num}
                                    className={`flex items-center gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors min-w-0 ${
                                        step.done
                                            ? 'bg-white border-brand-green/40 text-brand-dark shadow-2xs'
                                            : 'bg-white/60 border-brand-dark/10 text-brand-dark/55'
                                    }`}
                                >
                                    <span className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[10px] font-extrabold ${
                                        step.done ? 'bg-brand-dark text-brand-light' : 'bg-brand-dark/10 text-brand-dark/60'
                                    }`}>
                                        {step.done ? '✓' : step.num}
                                    </span>
                                    <span className="truncate">{step.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Mobile: collapsible order summary */}
                <div className="lg:hidden mb-5 bg-white rounded-3xl border border-brand-dark/10 overflow-hidden">
                    <button
                        type="button"
                        onClick={()=>setSummaryOpen(open=>!open)}
                        aria-expanded={summaryOpen}
                        aria-controls="mobile-order-summary"
                        className="w-full flex items-center gap-3 px-5 py-4 text-left cursor-pointer"
                    >
                        <span className="w-9 h-9 shrink-0 rounded-xl bg-brand-light/50 border border-brand-dark/10 flex items-center justify-center text-brand-dark"><ShoppingBag size={17}/></span>
                        <span className="flex-1 min-w-0">
                            <span className="block text-sm font-extrabold text-brand-dark truncate">{summaryOpen?'Hide':'Show'} summary</span>
                            <span className="block text-xs text-brand-dark/55 truncate">{items.length} {items.length===1?'item':'items'} · {mobileDeliveryHint}</span>
                        </span>
                        <span className="text-base font-extrabold text-brand-dark">{naira(grandTotal)}</span>
                        <ChevronDown size={18} className={`shrink-0 text-brand-dark/60 transition-transform ${summaryOpen?'rotate-180':''}`}/>
                    </button>
                    {summaryOpen && (
                        <div id="mobile-order-summary" className="px-5 pb-5 pt-4 border-t border-brand-dark/[0.08]">
                            {itemList('light')}
                            <div className="mt-5 pt-4 border-t border-brand-dark/[0.08] space-y-2.5 text-sm">
                                <div className="flex justify-between text-brand-dark/65"><span>Subtotal</span><span className="font-bold text-brand-dark">{naira(cartTotal)}</span></div>
                                <div className="flex justify-between text-brand-dark/65"><span>Delivery</span><span className={`font-bold ${!selectedZone?'text-brand-dark/55':'text-brand-green'}`}>{deliveryLabel}</span></div>
                                {freeThreshold !== null && (
                                    <div className="text-xs font-semibold text-brand-green bg-brand-light/25 border border-brand-dark/10 rounded-xl px-3 py-2.5 space-y-1.5">
                                        <p>
                                            {freeUnlocked
                                                ? `Free delivery unlocked (orders ${naira(freeThreshold)}+)`
                                                : `Add ${naira(amountToFree!)} more for free delivery`}
                                        </p>
                                        <div className="h-1.5 w-full rounded-full bg-brand-dark/10 overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-brand-green transition-all duration-300"
                                                style={{ width: `${freeProgressPct}%` }}
                                            />
                                        </div>
                                    </div>
                                )}
                                <div className="flex justify-between items-baseline pt-2 border-t border-brand-dark/[0.08] font-extrabold text-brand-dark">
                                    <span>{selectedZone?'Total':'Items total'}</span>
                                    <span className="text-base">{naira(grandTotal)}</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column: Forms */}
                    <div className="lg:col-span-7 space-y-5 sm:space-y-6 min-w-0">
                        {error && <div role="alert" className="ws-error"><p>{error}</p></div>}
                        {createdOrder && <div className="delivery-saved-order">Order #{createdOrder.id} is saved with your delivery request. Retrying payment will use this order. <a href="/orders">Review My orders</a></div>}
                        <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-5 sm:space-y-6"><fieldset disabled={loading || !!createdOrder} className="space-y-5 sm:space-y-6 min-w-0">
                            {/* Shipping Address */}
                            <div className={cardClass}>
                                {sectionHeader('01',MapPin,'bg-brand-light/50','Delivery Address','Where should we dispatch your harvest order?')}
                                <div className="space-y-4 sm:space-y-5">
                                    <div>
                                        <label htmlFor="checkout-zone" className={labelClass}>Delivery Zone</label>
                                        <select
                                            id="checkout-zone"
                                            required
                                            value={zoneChoice}
                                            onChange={e=>handleZoneChange(e.target.value)}
                                            className={inputClass}
                                        >
                                            <option value="">{zonesState.loading?'Loading delivery zones…':'Select your delivery area'}</option>
                                            {zones.map(z=>(
                                                <option key={z.id} value={String(z.id)}>
                                                    {z.name} ({z.state}) — {naira(z.fee)}
                                                </option>
                                            ))}
                                            <option value="outside">My area is not listed</option>
                                        </select>
                                        {zonesState.loading && <p className="mt-1.5 text-xs text-brand-dark/55">Loading available delivery zones…</p>}
                                        {zonesState.error && (
                                            <p className="mt-1.5 text-xs text-red-700 font-semibold flex items-center gap-2">
                                                <span>{zonesState.error}</span>
                                                <button type="button" onClick={zonesState.retry} className="underline cursor-pointer">Retry</button>
                                            </p>
                                        )}
                                        {zoneChoice === 'outside' && (
                                            <div role="status" className="mt-2.5 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                                                We don&apos;t deliver to your area yet. We&apos;re expanding our routes—please check back soon.
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <label htmlFor="checkout-address" className={labelClass}>Street Address</label>
                                        <input id="checkout-address" required type="text" name="address" autoComplete="street-address" value={formData.address} onChange={handleChange} className={inputClass} placeholder="House no., street, landmark"/>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                        <div className="min-w-0">
                                            <label htmlFor="checkout-city" className={labelClass}>City / Town</label>
                                            <input id="checkout-city" required type="text" name="city" autoComplete="address-level2" value={formData.city} onChange={handleChange} className={inputClass} placeholder="City"/>
                                        </div>
                                        <div className="min-w-0">
                                            <label htmlFor="checkout-state" className={labelClass}>State</label>
                                            <input id="checkout-state" required type="text" name="state" autoComplete="address-level1" value={formData.state} onChange={handleChange} className={inputClass} placeholder="State"/>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <DeliveryChoice data={availability.data} loading={availability.loading} error={availability.error} retry={availability.retry} preference={deliveryPreference} selected={preferredDate} onPreference={setDeliveryPreference} onDate={setPreferredDate}/>

                            {/* Payment Method */}
                            <div className={cardClass}>
                                {sectionHeader('03',CreditCard,'bg-brand-yellow/40','Payment Method','Choose how you would like to settle your order')}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                                    {paymentOptions.map(({value,title,text,icon:Icon})=>{
                                        const selected=formData.paymentMethod===value;
                                        return (
                                            <label
                                                key={value}
                                                className={`relative flex flex-row items-center gap-3 p-4 pr-12 sm:flex-col sm:items-start sm:gap-0 sm:p-5 rounded-2xl cursor-pointer transition-all border-2 ${
                                                    selected ? 'border-brand-dark bg-brand-light/20' : 'border-brand-dark/10 bg-[#FAF8F5] hover:border-brand-dark/30'
                                                }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="paymentMethod"
                                                    value={value}
                                                    checked={selected}
                                                    onChange={() => setFormData(prev => ({ ...prev, paymentMethod: value }))}
                                                    className="absolute top-1/2 -translate-y-1/2 right-4 sm:top-4 sm:translate-y-0 w-4 h-4 accent-brand-dark cursor-pointer"
                                                />
                                                <div className="w-10 h-10 shrink-0 rounded-xl bg-white border border-brand-dark/10 flex items-center justify-center text-brand-dark sm:mb-3"><Icon size={20}/></div>
                                                <div className="min-w-0">
                                                    <span className="block font-extrabold text-brand-dark text-[15px] sm:text-base">{title}</span>
                                                    <span className="block text-xs text-brand-dark/60 mt-0.5 font-medium">{text}</span>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>
                        </fieldset></form>
                    </div>

                    {/* Desktop: Order Summary (sticky) */}
                    <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-28 self-start">
                        <div className="bg-brand-dark p-8 rounded-3xl text-white shadow-xl">
                            <h2 className="text-lg font-extrabold mb-6 pb-4 border-b border-white/10 flex items-center gap-2.5">
                                <ShoppingBag size={18} className="text-brand-light" />
                                <span>Order Summary ({items.length})</span>
                            </h2>
                            <div className="mb-6 max-h-[280px] overflow-y-auto custom-scrollbar pr-1">{itemList('dark')}</div>
                            <div className="border-t border-white/10 pt-5 space-y-3 text-sm">
                                <div className="flex justify-between text-white/70"><span>Subtotal</span><span className="font-bold text-white">{naira(cartTotal)}</span></div>
                                <div className="flex justify-between text-white/70"><span>Delivery</span><span className={`font-bold ${!selectedZone?'text-white/60':'text-brand-light'}`}>{deliveryLabel}</span></div>
                                {freeThreshold !== null && (
                                    <div className="text-xs font-semibold text-brand-light bg-white/10 border border-white/15 rounded-xl px-3 py-2.5 space-y-1.5">
                                        <p>
                                            {freeUnlocked
                                                ? `Free delivery unlocked (orders ${naira(freeThreshold)}+)`
                                                : `Add ${naira(amountToFree!)} more for free delivery`}
                                        </p>
                                        <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-brand-light transition-all duration-300"
                                                style={{ width: `${freeProgressPct}%` }}
                                            />
                                        </div>
                                    </div>
                                )}
                                <div className="flex justify-between items-baseline text-2xl font-extrabold text-brand-light border-t border-white/15 pt-4 mt-2">
                                    <span className="text-sm font-bold text-white/80">{selectedZone?'Total':'Items total'}</span>
                                    <span>{naira(grandTotal)}</span>
                                </div>
                            </div>
                            <div className="checkout-delivery-summary"><span>{deliveryPreference==='SPLIT'?'Preferred first delivery':'Preferred delivery'}</span><strong>{preferredLabel}</strong><small>{deliveryPreference==='SPLIT'?'Separate deliveries allowed':'Everything together'} · Dates confirmed by Farmmerce</small></div>
                            {needsAttention && (
                                <p className="mt-3 text-xs font-semibold text-brand-yellow bg-white/10 border border-white/15 rounded-lg px-3 py-2">
                                    {availability.error
                                        ? 'Some basket items need availability confirmation in the form on the left.'
                                        : !selectedZone
                                            ? (zoneChoice==='outside'?'Choose an available delivery zone on the left to continue.':'Select your delivery zone on the left to see your total.')
                                            : 'Select your preferred delivery day on the left to enable checkout.'}
                                </p>
                            )}
                            <button form="checkout-form" type="submit" disabled={ctaDisabled} className="w-full bg-brand-light text-brand-dark py-4 rounded-xl font-extrabold text-sm uppercase tracking-wider mt-4 hover:bg-white transition-all shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer">
                                <span>{ctaLabel}</span>{!loading && <CheckCircle size={18} />}
                            </button>
                            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-white/55 font-medium">
                                <ShieldCheck size={14} className="text-brand-light" />
                                <span>Your preferred day is a request, not a confirmed delivery</span>
                            </div>
                        </div>
                    </aside>
                </div>

                {/* Mobile: sticky total + place-order bar */}
                <div className="lg:hidden sticky bottom-0 z-30 -mx-4 sm:-mx-6 mt-6 px-4 sm:px-6 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] bg-[#FAF8F5]/95 backdrop-blur border-t border-brand-dark/10">
                    <div className="flex items-end justify-between gap-3 mb-2.5">
                        <div className="min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-dark/55 truncate">{selectedZone?'Total':'Items total'} · {mobileDeliveryHint}</p>
                            <p className="text-xl font-extrabold text-brand-dark leading-tight">{naira(grandTotal)}</p>
                        </div>
                        <p className={`text-right text-xs leading-snug min-w-0 ${preferredDate?'text-brand-dark/70':'text-brand-dark/50'}`}>
                            <span className="block font-bold">{deliveryPreference==='SPLIT'?'First delivery':'Delivery'}</span>
                            <span className="block truncate">{preferredDate?deliveryDayLabel(preferredDate):'Pick a day above'}</span>
                        </p>
                    </div>
                    {needsAttention && availability.error && <p className="mb-2 text-xs font-semibold text-brand-dark/70">Some items need availability confirmation above.</p>}
                    <button form="checkout-form" type="submit" disabled={ctaDisabled} className="w-full bg-brand-dark text-white py-3.5 rounded-xl font-extrabold text-sm tracking-wide hover:bg-brand-green transition-all disabled:opacity-45 flex items-center justify-center gap-2 cursor-pointer">
                        <span className="truncate">{preview?'Preview only · ordering disabled':ctaLabel}</span>{!loading && <CheckCircle size={17} className="shrink-0"/>}
                    </button>
                </div>
            </main>
            <Footer />
        </div>
    );
}
