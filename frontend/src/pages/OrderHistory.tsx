import DeliveryPlan from '../components/DeliveryPlan';
import ProductImage from '../components/ProductImage';
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShoppingBag, ChevronRight, Clock, MapPin, CreditCard, User, Star, X } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../api';

export default function OrderHistory() {
    const { user } = useAuth();
    const [orders, setOrders] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [reviewingItem, setReviewingItem] = useState<any>(null);
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!user) return;

        api.get(`/orders?buyerId=${user.id}`)
            .then((res) => res.json())
            .then((data) => {
                setOrders(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch((err) => {
                console.error(err);
                setLoading(false);
            });
    }, [user]);

    const handleReviewSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !reviewingItem) return;

        setSubmitting(true);
        try {
            const res = await api.post(`/products/${reviewingItem.productId}/reviews`, {
                userId: user.id,
                rating,
                comment,
            });

            if (res.ok) {
                setReviewingItem(null);
                setRating(5);
                setComment('');
                alert('Review submitted successfully!');
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to submit review');
            }
        } catch (err) {
            console.error(err);
            alert('An error occurred');
        } finally {
            setSubmitting(false);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'DELIVERED':
                return 'bg-brand-light text-brand-dark';
            case 'SHIPPED':
                return 'bg-sky-100 text-sky-900';
            case 'READY_FOR_PICKUP':
                return 'bg-amber-100 text-amber-900';
            case 'CONFIRMED':
                return 'bg-emerald-100 text-emerald-900';
            default:
                return 'bg-brand-yellow text-brand-dark';
        }
    };

    return (
        <div className="min-h-screen bg-[#FAF8F5] flex flex-col font-sans">
            <Navbar />
            <main className="brand-commerce-main flex-1 pt-28 pb-16 px-4 sm:px-6 lg:px-8">
                <div className="max-w-5xl mx-auto">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                        <div>
                            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-green">
                                Purchase History
                            </span>
                            <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark tracking-tight mt-0.5">
                                Your Orders
                            </h1>
                            <p className="text-brand-dark/60 mt-1 text-sm sm:text-base">
                                Track fulfillment status and review your delivered items
                            </p>
                        </div>
                        <Link
                            to="/market"
                            className="inline-flex items-center gap-2 px-5 py-3 bg-white text-brand-dark border border-brand-dark/15 rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-brand-dark hover:text-brand-light transition-all shadow-xs self-start sm:self-auto"
                        >
                            <span>Continue Shopping</span>
                            <ChevronRight size={15} />
                        </Link>
                    </div>

                    {loading ? (
                        <div className="text-center py-24 bg-white rounded-3xl border border-brand-dark/10 shadow-xs">
                            <div className="animate-spin rounded-full h-10 w-10 border-2 border-brand-dark border-t-transparent mx-auto" />
                            <p className="mt-4 text-brand-dark/60 font-semibold text-sm">Loading your orders…</p>
                        </div>
                    ) : orders.length === 0 ? (
                        <div className="bg-white rounded-3xl shadow-xs border border-brand-dark/10 p-12 sm:p-16 text-center">
                            <div className="bg-brand-light/40 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-brand-dark/10">
                                <ShoppingBag className="text-brand-dark" size={34} />
                            </div>
                            <h2 className="text-2xl font-extrabold text-brand-dark mb-2">No orders placed yet</h2>
                            <p className="text-brand-dark/60 mb-8 max-w-sm mx-auto text-sm leading-relaxed">
                                You haven&apos;t made any purchases yet. Explore fresh harvests and food bundles in the marketplace.
                            </p>
                            <Link
                                to="/market"
                                className="inline-flex items-center justify-center px-7 py-3.5 bg-brand-dark text-brand-light font-extrabold rounded-xl hover:bg-brand-green hover:text-white transition-all shadow-sm text-xs uppercase tracking-wider"
                            >
                                Browse Marketplace
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {orders.map((order, idx) => (
                                <motion.div
                                    key={order.id}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.05 }}
                                    className="bg-white rounded-3xl shadow-xs border border-brand-dark/10 overflow-hidden"
                                >
                                    {/* Order Header Bar */}
                                    <div className="px-6 py-4 bg-brand-dark text-white flex flex-wrap items-center justify-between gap-4">
                                        <div className="flex flex-wrap items-center gap-6 sm:gap-8">
                                            <div>
                                                <p className="text-[10px] text-white/55 uppercase font-bold tracking-wider mb-0.5">
                                                    Order Placed
                                                </p>
                                                <p className="text-xs sm:text-sm font-bold">
                                                    {new Date(order.createdAt).toLocaleDateString(undefined, {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        year: 'numeric',
                                                    })}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-white/55 uppercase font-bold tracking-wider mb-0.5">
                                                    Total Amount
                                                </p>
                                                <p className="text-sm sm:text-base font-extrabold text-brand-light">
                                                    ₦{Number(order.totalAmount).toLocaleString()}
                                                </p>
                                            </div>
                                            <div className="hidden sm:block">
                                                <p className="text-[10px] text-white/55 uppercase font-bold tracking-wider mb-0.5">
                                                    Reference
                                                </p>
                                                <p className="text-xs font-mono text-white/75">
                                                    #ORDER-{String(order.id).padStart(4, '0')}
                                                </p>
                                            </div>
                                        </div>
                                        <div
                                            className={`px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${getStatusBadge(
                                                order.status
                                            )}`}
                                        >
                                            {order.status.replace(/_/g, ' ')}
                                        </div>
                                    </div>

                                    <div className="p-6 sm:p-7">
                                        {/* Status Alerts */}
                                        {(order.trackingNote || order.deliveryAgent) && (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                                                {order.trackingNote && (
                                                    <div className="bg-[#FAF8F5] border border-brand-dark/10 rounded-2xl p-4 flex items-start gap-3">
                                                        <div className="p-2 bg-brand-light/50 rounded-xl text-brand-dark">
                                                            <Clock size={18} />
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] font-extrabold text-brand-dark/50 uppercase tracking-wider mb-0.5">
                                                                Latest Update
                                                            </p>
                                                            <p className="text-xs sm:text-sm text-brand-dark font-semibold">
                                                                {order.trackingNote}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}

                                                {order.deliveryAgent && (
                                                    <div className="bg-[#FAF8F5] border border-brand-dark/10 rounded-2xl p-4 flex items-start gap-3">
                                                        <div className="p-2 bg-brand-yellow/40 rounded-xl text-brand-dark">
                                                            <User size={18} />
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] font-extrabold text-brand-dark/50 uppercase tracking-wider mb-0.5">
                                                                Courier Assigned
                                                            </p>
                                                            <p className="text-xs sm:text-sm text-brand-dark font-semibold">
                                                                {order.deliveryAgent.name}{' '}
                                                                {order.deliveryAgent.phone
                                                                    ? `(${order.deliveryAgent.phone})`
                                                                    : ''}
                                                            </p>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        <DeliveryPlan orderId={order.id}/><div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                            <div className="md:col-span-2 space-y-4">
                                                {order.items?.map((item: any) => (
                                                    <div
                                                        key={item.id}
                                                        className="flex gap-4 items-center p-3 rounded-2xl bg-[#FAF8F5] border border-brand-dark/[0.06]"
                                                    >
                                                        <div className="w-16 h-16 rounded-xl bg-white overflow-hidden flex-shrink-0 border border-brand-dark/10">
                                                            <ProductImage
                                                                src={
                                                                    item.product?.imageUrl || 'https://placehold.co/200'
                                                                }
                                                                alt={item.product?.name}
                                                                className="w-full h-full object-cover"
                                                            />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <Link
                                                                to="/market"
                                                                className="text-sm sm:text-base font-extrabold text-brand-dark hover:text-brand-green transition-colors block truncate"
                                                            >
                                                                {item.product?.name}
                                                            </Link>
                                                            <div className="flex items-center gap-3 mt-1">
                                                                <span className="text-xs font-bold bg-white text-brand-dark/70 px-2.5 py-0.5 rounded-md border border-brand-dark/10">
                                                                    Qty: {item.quantity}
                                                                </span>
                                                                <span className="text-sm font-extrabold text-brand-dark">
                                                                    ₦{Number(item.price).toLocaleString()}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        {order.status === 'DELIVERED' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setReviewingItem(item)}
                                                                className="px-4 py-2 bg-brand-dark text-brand-light rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
                                                            >
                                                                <Star size={14} />
                                                                <span>Review</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>

                                            <div className="space-y-5 pt-5 md:pt-0 border-t md:border-t-0 md:border-l border-brand-dark/10 md:pl-8 flex flex-col justify-center">
                                                <div className="flex items-start gap-3">
                                                    <div className="p-2 bg-[#FAF8F5] rounded-xl text-brand-dark/60 border border-brand-dark/10">
                                                        <MapPin size={16} />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-extrabold text-brand-dark/50 uppercase tracking-wider mb-0.5">
                                                            Shipping To
                                                        </p>
                                                        <p className="text-xs sm:text-sm text-brand-dark leading-relaxed font-semibold">
                                                            {order.shippingAddress || 'No address provided'}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-start gap-3">
                                                    <div className="p-2 bg-[#FAF8F5] rounded-xl text-brand-dark/60 border border-brand-dark/10">
                                                        <CreditCard size={16} />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-extrabold text-brand-dark/50 uppercase tracking-wider mb-0.5">
                                                            Payment Method
                                                        </p>
                                                        <p className="text-xs sm:text-sm text-brand-dark font-semibold">
                                                            {order.paymentMethod === 'cod'
                                                                ? 'Pay on Delivery'
                                                                : 'Card / Transfer'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            </main>

            {/* Review Modal */}
            {reviewingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-brand-dark/70 backdrop-blur-sm"
                        onClick={() => setReviewingItem(null)}
                    />
                    <div className="bg-white rounded-3xl w-full max-w-lg relative z-10 overflow-hidden shadow-2xl border border-brand-dark/10">
                        <div className="p-6 sm:p-8">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-extrabold text-brand-dark">Review Product</h3>
                                <button
                                    type="button"
                                    onClick={() => setReviewingItem(null)}
                                    className="p-2 hover:bg-[#FAF8F5] rounded-full transition-colors cursor-pointer"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="flex gap-4 items-center mb-6 p-3.5 bg-[#FAF8F5] rounded-2xl border border-brand-dark/10">
                                <ProductImage
                                    src={reviewingItem.product?.imageUrl || 'https://placehold.co/200'}
                                    alt={reviewingItem.product?.name}
                                    className="w-14 h-14 object-cover rounded-xl"
                                />
                                <p className="font-extrabold text-brand-dark text-base">
                                    {reviewingItem.product?.name}
                                </p>
                            </div>

                            <form onSubmit={handleReviewSubmit} className="space-y-5">
                                <div>
                                    <label className="block text-xs font-extrabold uppercase tracking-wider text-brand-dark/70 mb-2">
                                        Rating
                                    </label>
                                    <div className="flex gap-2">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <button
                                                key={s}
                                                type="button"
                                                onClick={() => setRating(s)}
                                                className="p-1 transition-transform active:scale-95 cursor-pointer"
                                            >
                                                <Star
                                                    size={28}
                                                    className={`${
                                                        s <= rating
                                                            ? 'text-amber-400 fill-amber-400'
                                                            : 'text-brand-dark/15'
                                                    } transition-colors`}
                                                />
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-extrabold uppercase tracking-wider text-brand-dark/70 mb-2">
                                        Comment
                                    </label>
                                    <textarea
                                        value={comment}
                                        onChange={(e) => setComment(e.target.value)}
                                        className="w-full h-28 px-4 py-3 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-sm focus:outline-none focus:border-brand-green transition-colors resize-none"
                                        placeholder="Share your feedback on quality and freshness…"
                                        required
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full py-3.5 bg-brand-dark text-brand-light font-extrabold text-xs uppercase tracking-wider rounded-xl hover:bg-brand-green hover:text-white transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    {submitting ? 'Submitting…' : 'Post Review'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}
