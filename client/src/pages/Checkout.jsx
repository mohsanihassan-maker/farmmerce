import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';

const Checkout = () => {
    const { cartItems, total, clearCart } = useCart();
    const { token } = useAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [complete, setComplete] = useState(false);
    const [formData, setFormData] = useState({
        name: '', phone: '', address: ''
    });

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        setLoading(true);

        // Prepare order data
        const orderData = {
            total: total + 500,
            shippingAddress: formData.address,
            phone: formData.phone,
            items: cartItems.map(item => ({
                productId: item.id,
                quantity: item.quantity,
                price: item.price
            }))
        };

        try {
            const response = await fetch('http://localhost:5000/api/orders', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(orderData)
            });

            if (response.ok) {
                clearCart();
                setComplete(true);
                setTimeout(() => {
                    navigate('/dashboard');
                }, 3000);
            }
        } catch (error) {
            console.error("Order failed", error);
        } finally {
            setLoading(false);
        }
    };

    if (complete) {
        return (
            <div className="min-h-screen bg-neutral-50 flex flex-col items-center justify-center p-6 text-center">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-6 animate-in zoom-in">
                    <CheckCircle size={40} />
                </div>
                <h2 className="text-3xl font-bold text-primary mb-2">Order Confirmed!</h2>
                <p className="text-neutral-600">Thank you for supporting local farmers. Redirecting...</p>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-neutral-50 px-6 py-12">
            <div className="container mx-auto max-w-2xl">
                <h1 className="text-3xl font-bold text-primary mb-8">Checkout</h1>

                <form onSubmit={handlePlaceOrder} className="bg-white p-8 rounded-2xl shadow-sm border border-neutral-100 space-y-6">
                    <h2 className="text-xl font-bold text-neutral-800 border-b border-neutral-100 pb-4">Shipping Information</h2>
                    <div className="grid md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 mb-1">Full Name</label>
                            <input name="name" onChange={handleInputChange} required type="text" className="w-full px-4 py-2 rounded-xl border border-neutral-200 outline-none focus:border-primary" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 mb-1">Phone</label>
                            <input name="phone" onChange={handleInputChange} required type="tel" className="w-full px-4 py-2 rounded-xl border border-neutral-200 outline-none focus:border-primary" />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-1">Address</label>
                        <input name="address" onChange={handleInputChange} required type="text" className="w-full px-4 py-2 rounded-xl border border-neutral-200 outline-none focus:border-primary" />
                    </div>

                    <h2 className="text-xl font-bold text-neutral-800 border-b border-neutral-100 pb-4 pt-4">Payment Method</h2>
                    <div className="grid md:grid-cols-3 gap-4">
                        <div className="border border-primary bg-primary/5 p-4 rounded-xl flex items-center justify-center font-bold text-primary cursor-pointer">Credit Card</div>
                        <div className="border border-neutral-200 p-4 rounded-xl flex items-center justify-center text-neutral-500 cursor-pointer hover:border-primary">PayPal</div>
                        <div className="border border-neutral-200 p-4 rounded-xl flex items-center justify-center text-neutral-500 cursor-pointer hover:border-primary">Cash on Delivery</div>
                    </div>

                    <div className="pt-6 border-t border-neutral-100">
                        <div className="flex justify-between items-center mb-6">
                            <span className="text-neutral-600">Total Amount</span>
                            <span className="text-2xl font-bold text-primary">₦{(total + 500).toLocaleString()}</span>
                            <span className="text-xs text-neutral-400 block">+ ₦500 Shipping</span>
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-light transition-colors shadow-lg shadow-primary/20"
                        >
                            {loading ? 'Processing...' : 'Place Order'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default Checkout;
