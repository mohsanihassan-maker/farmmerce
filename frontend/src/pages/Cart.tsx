import ProductImage from '../components/ProductImage';
import { useCart } from '../context/CartContext';
import { Trash2, ShoppingBag, ArrowRight, ArrowLeft, Sprout, Plus, Minus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function Cart() {
    const { items, removeFromCart, updateQuantity, cartTotal, itemCount } = useCart();
    const navigate = useNavigate();

    if (items.length === 0) {
        return (
            <div className="flex flex-col min-h-screen bg-[#FAF8F5] font-sans">
                <Navbar />
                <main className="brand-commerce-main flex-1 flex items-center justify-center pt-28 pb-16 px-4">
                    <div className="bg-white p-10 sm:p-14 rounded-3xl shadow-sm border border-brand-dark/10 flex flex-col items-center text-center max-w-lg w-full">
                        <div className="w-20 h-20 bg-brand-light/40 rounded-2xl flex items-center justify-center mb-5 border border-brand-dark/10">
                            <ShoppingBag className="h-9 w-9 text-brand-dark" />
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-dark mb-2 tracking-tight">
                            Your Basket is Empty
                        </h1>
                        <p className="text-brand-dark/60 text-sm sm:text-base mb-8 max-w-sm">
                            Browse fresh produce, agricultural inputs, livestock, or family bundles to start building your order.
                        </p>
                        <Link
                            to="/market"
                            className="inline-flex items-center gap-2 px-7 py-3.5 bg-brand-dark text-brand-light rounded-xl font-extrabold hover:bg-brand-green hover:text-white transition-all uppercase tracking-wider text-xs shadow-sm"
                        >
                            <span>Explore Marketplace</span>
                            <ArrowRight size={15} />
                        </Link>
                    </div>
                </main>
                <Footer />
            </div>
        );
    }

    return (
        <div className="bg-[#FAF8F5] min-h-screen font-sans flex flex-col">
            <Navbar />
            <main className="brand-commerce-main flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                    <div>
                        <Link
                            to="/market"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-dark/60 hover:text-brand-dark mb-2 transition-colors"
                        >
                            <ArrowLeft size={14} />
                            <span>Continue Shopping</span>
                        </Link>
                        <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark tracking-tight">
                            Shopping Basket
                        </h1>
                    </div>
                    <div className="flex items-center gap-3 self-start sm:self-end">
                        <span className="bg-brand-light text-brand-dark px-3.5 py-1.5 rounded-full font-extrabold text-xs border border-brand-dark/15">
                            {itemCount} {itemCount === 1 ? 'Unit' : 'Units'} ({items.length} {items.length === 1 ? 'product' : 'products'})
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Basket Items List */}
                    <div className="lg:col-span-8 bg-white rounded-3xl overflow-hidden border border-brand-dark/10 shadow-xs">
                        <ul className="divide-y divide-brand-dark/[0.08]">
                            {items.map((item) => (
                                <li
                                    key={item.productId}
                                    className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF8F5]/60 transition-colors"
                                >
                                    <div className="flex items-center gap-4 min-w-0">
                                        <div className="flex-shrink-0 h-20 w-20 bg-[#F3F6F3] rounded-2xl overflow-hidden border border-brand-dark/10">
                                            <ProductImage
                                                src={item.product?.imageUrl || 'https://placehold.co/200'}
                                                alt={item.product?.name || ''}
                                                className="h-full w-full object-cover"
                                            />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            {item.product?.farmer?.name && (
                                                <p className="text-[11px] font-bold text-brand-green flex items-center gap-1 mb-0.5">
                                                    <Sprout size={11} />
                                                    <span>{item.product.farmer.name}</span>
                                                </p>
                                            )}
                                            <h3 className="text-base sm:text-lg font-extrabold text-brand-dark truncate">
                                                {item.product?.name}
                                            </h3>
                                            <p className="text-xs text-brand-dark/55 font-semibold mt-0.5">
                                                <span>₦{Number(item.product?.price).toLocaleString()}</span>
                                                {item.product?.unit && (
                                                    <>
                                                        <span className="mx-1.5">/</span>
                                                        <span>{item.product.unit}</span>
                                                    </>
                                                )}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-brand-dark/[0.06]">
                                        <div className="inline-flex items-center bg-[#FAF8F5] text-brand-dark rounded-xl border border-brand-dark/15 overflow-hidden">
                                            <button
                                                type="button"
                                                aria-label={`Decrease quantity of ${item.product?.name}`}
                                                onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                                                className="px-2.5 py-1.5 hover:bg-brand-dark/10 transition-colors cursor-pointer"
                                            >
                                                <Minus className="h-3.5 w-3.5" />
                                            </button>
                                            <span className="px-3 py-1 font-extrabold text-xs min-w-[2.25rem] text-center" aria-live="polite">
                                                {item.quantity}
                                            </span>
                                            <button
                                                type="button"
                                                aria-label={`Increase quantity of ${item.product?.name}`}
                                                disabled={item.product?.stock !== undefined && item.quantity >= Number(item.product.stock)}
                                                onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                                                className="px-2.5 py-1.5 hover:bg-brand-dark/10 disabled:opacity-40 transition-colors cursor-pointer"
                                            >
                                                <Plus className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                        <div className="text-base sm:text-lg font-extrabold text-brand-dark min-w-[90px] text-right">
                                            ₦{(Number(item.product?.price) * item.quantity).toLocaleString()}
                                        </div>
                                        <button
                                            type="button"
                                            aria-label={`Remove ${item.product?.name} from basket`}
                                            onClick={() => removeFromCart(item.productId)}
                                            className="p-2 text-brand-dark/40 hover:text-brand-red hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Summary Card */}
                    <div className="lg:col-span-4">
                        <div className="bg-brand-dark text-white p-6 sm:p-7 rounded-3xl shadow-xl sticky top-24 border border-brand-dark">
                            <h2 className="text-lg font-extrabold text-white mb-5 pb-4 border-b border-white/10">
                                Basket Summary
                            </h2>

                            <div className="space-y-3 text-sm mb-6">
                                <div className="flex justify-between text-white/70">
                                    <span>Items ({itemCount} {itemCount === 1 ? 'unit' : 'units'})</span>
                                    <span className="font-bold text-white">₦{cartTotal.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-white/70">
                                    <span>Fulfillment</span>
                                    <span className="text-xs font-bold text-brand-light">Calculated at checkout</span>
                                </div>
                            </div>

                            <div className="flex justify-between items-baseline py-4 border-t border-white/15 mb-6">
                                <span className="text-sm font-bold text-white/80">Order Total</span>
                                <span className="text-2xl sm:text-3xl font-extrabold text-brand-light">
                                    ₦{cartTotal.toLocaleString()}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => navigate('/checkout')}
                                className="w-full bg-brand-light text-brand-dark py-4 rounded-xl font-extrabold text-sm uppercase tracking-wider hover:bg-white transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <span>Proceed to Checkout</span>
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
