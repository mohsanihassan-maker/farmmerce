import React from 'react';
import { useCart } from '../context/CartContext';
import { Trash2, Minus, Plus, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const Cart = () => {
    const { cartItems, updateQuantity, removeFromCart, total } = useCart();
    const navigate = useNavigate();

    if (cartItems.length === 0) {
        return (
            <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center p-4">
                <h2 className="text-2xl font-bold text-neutral-800 mb-4">Your Cart is Empty</h2>
                <Link to="/marketplace" className="px-6 py-3 bg-primary text-white rounded-xl">Browse Marketplace</Link>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-neutral-50 px-6 py-12">
            <div className="container mx-auto max-w-4xl">
                <h1 className="text-3xl font-bold text-primary mb-8">Shopping Cart</h1>

                <div className="grid md:grid-cols-3 gap-8">
                    <div className="md:col-span-2 space-y-4">
                        {cartItems.map(item => (
                            <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-neutral-100 flex items-center gap-4">
                                <div className="w-20 h-20 bg-neutral-100 rounded-lg shrink-0">
                                    {/* Image */}
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-bold text-neutral-800">{item.name}</h3>
                                    <p className="text-sm text-neutral-500">₦{item.price} / {item.unit}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-1 rounded-full hover:bg-neutral-100"><Minus size={16} /></button>
                                    <span className="font-bold w-6 text-center">{item.quantity}</span>
                                    <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-1 rounded-full hover:bg-neutral-100"><Plus size={16} /></button>
                                </div>
                                <div className="font-bold text-neutral-800 w-20 text-right">
                                    ₦{(item.price * item.quantity).toLocaleString()}
                                </div>
                                <button onClick={() => removeFromCart(item.id)} className="text-neutral-400 hover:text-red-500">
                                    <Trash2 size={20} />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="md:col-span-1">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-100 sticky top-24">
                            <h3 className="text-lg font-bold text-neutral-800 mb-4">Order Summary</h3>
                            <div className="flex justify-between mb-2 text-neutral-600">
                                <span>Subtotal</span>
                                <span>₦{total.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between mb-4 text-neutral-600">
                                <span>Delivery Fee</span>
                                <span>₦500.00</span>
                            </div>
                            <div className="border-t border-neutral-100 pt-4 flex justify-between font-bold text-xl text-primary mb-6">
                                <span>Total</span>
                                <span>₦{(total + 500).toLocaleString()}</span>
                            </div>
                            <button
                                onClick={() => navigate('/checkout')}
                                className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-light transition-colors shadow-lg shadow-primary/20 flex items-center justify-center gap-2"
                            >
                                Proceed to Checkout
                                <ArrowRight size={18} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Cart;
