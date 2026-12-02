import ProductImage from '../components/ProductImage';
import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { MapPin, CreditCard, Truck, CheckCircle, ShoppingBag, ArrowLeft, ShieldCheck } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { api } from '../api';
import DeliveryChoice, { earliestDay, deliveryDayLabel, type Availability } from '../components/DeliveryChoice';
import { useWorkspaceData } from '../components/workspace/data';

export interface CheckoutPreviewData { items: {productId:number;quantity:number;product?:any}[]; subtotal:number; availability:Availability; }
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
    const availability=useWorkspaceData<Availability>(`/fulfilment/availability?productIds=${encodeURIComponent(items.map(item=>item.productId).join(','))}`,previewData?.availability);
    const minimum=earliestDay(availability.data,deliveryPreference);
    useEffect(()=>{if(preferredDate && minimum && preferredDate<minimum)setPreferredDate('');},[minimum,preferredDate]);
    useEffect(()=>{if(!preview && items.length===0)navigate('/cart',{replace:true});},[items.length,navigate,preview]);
    const [formData, setFormData] = useState({ address: '', city: '', state: '', zip: '', paymentMethod: 'card' });
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFormData({ ...formData, [e.target.name]: e.target.value });
    const handlePlaceOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        if(preview)return;
        if(!user){navigate('/login');return;}
        if(!preferredDate || !availability.data || availability.error){setError('Review product availability and choose your preferred delivery day.');return;}
        setLoading(true);setError('');
        let waitingForPayment=false;
        try {
            if(formData.paymentMethod==='card' && (!(window as any).PaystackPop || !import.meta.env.VITE_PAYSTACK_PUBLIC_KEY))throw new Error('Card payment is currently unavailable. Choose pay on delivery or try again later.');
            let order=createdOrder;
            if(!order){
                const response=await api.post('/orders',{items:items.map(item=>({productId:item.productId,quantity:item.quantity})),shippingAddress:`${formData.address}, ${formData.city}, ${formData.state}`,paymentMethod:formData.paymentMethod,deliveryDate:preferredDate,deliveryPreference});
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
                const handler=(window as any).PaystackPop.setup({key:import.meta.env.VITE_PAYSTACK_PUBLIC_KEY,email:user.email,amount:Math.round(Number(order.totalAmount)*100),ref:payData.reference,
                    callback:async(payment:any)=>{try{const verifyRes=await api.post('/payments/verify',{reference:payment.reference,orderId:savedOrder.id});const body=await verifyRes.json();if(!verifyRes.ok)throw new Error(body.error||'Payment could not be confirmed. Review My orders before retrying.');clearCart();navigate('/orders');}catch(err){setError(err instanceof Error?err.message:'Payment could not be confirmed.');}finally{setLoading(false);}},
                    onClose:()=>{setError('Your order is saved, but payment is unfinished. Retry payment or review My orders.');setLoading(false);}
                });
                handler.openIframe();waitingForPayment=true;return;
            }
            clearCart();navigate('/orders');
        }catch(err){setError(err instanceof Error?err.message:'Your order could not be placed. Please retry.');}
        finally{if(!waitingForPayment)setLoading(false);}
    };
    if(!preview && items.length===0)return null;

    return (
        <div className="min-h-screen bg-[#FAF8F5] font-sans flex flex-col">
            <Navbar />
            {preview && <div className="checkout-preview-note">Checkout design preview · Sample items · Placing an order is disabled</div>}
            <main className="brand-commerce-main flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
                {/* Page Header */}
                <div className="mb-8">
                    <button
                        type="button"
                        onClick={() => navigate('/cart')}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-dark/60 hover:text-brand-dark mb-2 transition-colors cursor-pointer"
                    >
                        <ArrowLeft size={14} />
                        <span>Back to Basket</span>
                    </button>
                    <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark tracking-tight">Checkout</h1>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left Column: Forms */}
                    <div className="lg:col-span-7 space-y-6">
                        {error && <div role="alert" className="ws-error"><p>{error}</p></div>}
                        {createdOrder && <div className="delivery-saved-order">Order #{createdOrder.id} is saved with your delivery request. Retrying payment will use this order. <a href="/orders">Review My orders</a></div>}
                        <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-6"><fieldset disabled={loading || !!createdOrder} className="space-y-6 min-w-0">
                            {/* Shipping Address */}
                            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-dark/10 shadow-xs">
                                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-brand-dark/[0.08]">
                                    <div className="w-10 h-10 bg-brand-light/50 rounded-xl text-brand-dark flex items-center justify-center border border-brand-dark/10">
                                        <MapPin size={20} />
                                    </div>
                                    <div>
                                        <h2 className="text-lg sm:text-xl font-extrabold text-brand-dark">
                                            Delivery Address
                                        </h2>
                                        <p className="text-xs text-brand-dark/55">
                                            Where should we dispatch your harvest order?
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-5">
                                    <div>
                                        <label
                                            htmlFor="checkout-address"
                                            className="block text-xs font-extrabold text-brand-dark/70 mb-1.5 uppercase tracking-wider"
                                        >
                                            Street Address
                                        </label>
                                        <input
                                            id="checkout-address"
                                            required
                                            type="text"
                                            name="address"
                                            value={formData.address}
                                            onChange={handleChange}
                                            className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-sm font-semibold text-brand-dark focus:bg-white focus:border-brand-green outline-none transition-all"
                                            placeholder="House number, street name, landmark"
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label
                                                htmlFor="checkout-city"
                                                className="block text-xs font-extrabold text-brand-dark/70 mb-1.5 uppercase tracking-wider"
                                            >
                                                City / Town
                                            </label>
                                            <input
                                                id="checkout-city"
                                                required
                                                type="text"
                                                name="city"
                                                value={formData.city}
                                                onChange={handleChange}
                                                className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-sm font-semibold text-brand-dark focus:bg-white focus:border-brand-green outline-none transition-all"
                                                placeholder="Enter city"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="checkout-state"
                                                className="block text-xs font-extrabold text-brand-dark/70 mb-1.5 uppercase tracking-wider"
                                            >
                                                State
                                            </label>
                                            <input
                                                id="checkout-state"
                                                required
                                                type="text"
                                                name="state"
                                                value={formData.state}
                                                onChange={handleChange}
                                                className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-sm font-semibold text-brand-dark focus:bg-white focus:border-brand-green outline-none transition-all"
                                                placeholder="Enter state"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <DeliveryChoice data={availability.data} loading={availability.loading} error={availability.error} retry={availability.retry} preference={deliveryPreference} selected={preferredDate} onPreference={setDeliveryPreference} onDate={setPreferredDate}/>
                            {/* Payment Method */}
                            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-brand-dark/10 shadow-xs">
                                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-brand-dark/[0.08]">
                                    <div className="w-10 h-10 bg-brand-yellow/40 rounded-xl text-brand-dark flex items-center justify-center border border-brand-dark/10">
                                        <CreditCard size={20} />
                                    </div>
                                    <div>
                                        <h2 className="text-lg sm:text-xl font-extrabold text-brand-dark">
                                            Payment Method
                                        </h2>
                                        <p className="text-xs text-brand-dark/55">
                                            Choose how you would like to settle your order
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <label
                                        onClick={() => setFormData(prev => ({ ...prev, paymentMethod: 'card' }))}
                                        className={`relative flex flex-col p-5 rounded-2xl cursor-pointer transition-all border-2 ${
                                            formData.paymentMethod === 'card'
                                                ? 'border-brand-dark bg-brand-light/20'
                                                : 'border-brand-dark/10 bg-[#FAF8F5] hover:border-brand-dark/30'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            value="card"
                                            checked={formData.paymentMethod === 'card'}
                                            onChange={() => setFormData(prev => ({ ...prev, paymentMethod: 'card' }))}
                                            className="absolute top-4 right-4 w-4 h-4 accent-brand-dark cursor-pointer"
                                        />
                                        <div className="w-10 h-10 rounded-xl bg-white border border-brand-dark/10 flex items-center justify-center text-brand-dark mb-3">
                                            <CreditCard size={20} />
                                        </div>
                                        <span className="block font-extrabold text-brand-dark text-base">
                                            Card / Bank Transfer
                                        </span>
                                        <span className="block text-xs text-brand-dark/60 mt-0.5 font-medium">
                                            Pay for your items via Paystack
                                        </span>
                                    </label>

                                    <label
                                        onClick={() => setFormData(prev => ({ ...prev, paymentMethod: 'cod' }))}
                                        className={`relative flex flex-col p-5 rounded-2xl cursor-pointer transition-all border-2 ${
                                            formData.paymentMethod === 'cod'
                                                ? 'border-brand-dark bg-brand-light/20'
                                                : 'border-brand-dark/10 bg-[#FAF8F5] hover:border-brand-dark/30'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="paymentMethod"
                                            value="cod"
                                            checked={formData.paymentMethod === 'cod'}
                                            onChange={() => setFormData(prev => ({ ...prev, paymentMethod: 'cod' }))}
                                            className="absolute top-4 right-4 w-4 h-4 accent-brand-dark cursor-pointer"
                                        />
                                        <div className="w-10 h-10 rounded-xl bg-white border border-brand-dark/10 flex items-center justify-center text-brand-dark mb-3">
                                            <Truck size={20} />
                                        </div>
                                        <span className="block font-extrabold text-brand-dark text-base">
                                            Pay on Delivery
                                        </span>
                                        <span className="block text-xs text-brand-dark/60 mt-0.5 font-medium">
                                            Cash or transfer upon arrival
                                        </span>
                                    </label>
                                </div>
                            </div>
                        </fieldset></form>
                    </div>

                    {/* Right Column: Order Summary */}
                    <div className="lg:col-span-5">
                        <div className="bg-brand-dark p-6 sm:p-8 rounded-3xl text-white shadow-xl sticky top-24">
                            <h2 className="text-lg font-extrabold mb-6 pb-4 border-b border-white/10 flex items-center gap-2.5">
                                <ShoppingBag size={18} className="text-brand-light" />
                                <span>Order Summary ({items.length})</span>
                            </h2>

                            <div className="space-y-4 mb-6 max-h-[280px] overflow-y-auto custom-scrollbar pr-1">
                                {items.map((item) => (
                                    <div key={item.productId} className="flex items-center gap-3.5">
                                        <div className="flex-shrink-0 w-14 h-14 bg-white/10 rounded-xl overflow-hidden border border-white/10">
                                            <ProductImage
                                                src={item.product?.imageUrl}
                                                alt={item.product?.name}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start gap-2">
                                                <h3 className="font-bold text-sm text-white truncate">
                                                    {item.product?.name}
                                                </h3>
                                                <p className="font-extrabold text-sm text-brand-light shrink-0">
                                                    ₦{(Number(item.product?.price) * item.quantity).toLocaleString()}
                                                </p>
                                            </div>
                                            <p className="text-white/55 text-xs mt-0.5">
                                                Qty: {item.quantity} × ₦{Number(item.product?.price).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="border-t border-white/10 pt-5 space-y-3 text-sm">
                                <div className="flex justify-between text-white/70">
                                    <span>Subtotal</span>
                                    <span className="font-bold text-white">₦{cartTotal.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-white/70">
                                    <span>Delivery</span>
                                    <span className="text-brand-light font-bold">To be confirmed</span>
                                </div>
                                <div className="flex justify-between items-baseline text-2xl font-extrabold text-brand-light border-t border-white/15 pt-4 mt-2">
                                    <span className="text-sm font-bold text-white/80">Items total</span>
                                    <span>₦{cartTotal.toLocaleString()}</span>
                                </div>
                            </div>

                            <div className="checkout-delivery-summary"><span>{deliveryPreference==='SPLIT'?'Preferred first delivery':'Preferred delivery'}</span><strong>{preferredDate?deliveryDayLabel(preferredDate):'Choose your preferred day'}</strong><small>{deliveryPreference==='SPLIT'?'Separate deliveries allowed':'Everything together'} · Dates confirmed by Farmmerce</small></div>
                            {!preview && !loading && (availability.error || !preferredDate) && (
                                <p className="mt-3 text-xs font-semibold text-brand-yellow bg-white/10 border border-white/15 rounded-lg px-3 py-2">
                                    {availability.error
                                        ? 'Some basket items need availability confirmation in the form on the left.'
                                        : 'Select your preferred delivery day on the left to enable checkout.'}
                                </p>
                            )}
                            <button
                                form="checkout-form"
                                type="submit"
                                disabled={preview || loading || availability.loading || !!availability.error || !preferredDate}
                                className="w-full bg-brand-light text-brand-dark py-4 rounded-xl font-extrabold text-sm uppercase tracking-wider mt-4 hover:bg-white transition-all shadow-lg disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                            >
                                {loading ? (
                                    'Processing Order…'
                                ) : (
                                    <>
                                        <span>{preview?'Preview · ordering disabled':createdOrder?'Retry payment':'Confirm & place order'}</span>
                                        <CheckCircle size={18} />
                                    </>
                                )}
                            </button>

                            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-white/55 font-medium">
                                <ShieldCheck size={14} className="text-brand-light" />
                                <span>Your preferred day is a request, not a confirmed delivery</span>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
