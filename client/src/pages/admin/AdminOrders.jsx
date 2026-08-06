import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Package, Truck, CheckCircle, Clock } from 'lucide-react';

const AdminOrders = () => {
    const { token } = useAuth();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchOrders();
    }, []);

    const fetchOrders = async () => {
        try {
            const res = await fetch('http://localhost:5000/api/orders', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) setOrders(await res.json());
        } catch (error) {
            console.error("Error fetching orders", error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status) {
            case 'PENDING': return 'bg-yellow-100 text-yellow-800';
            case 'SHIPPED': return 'bg-blue-100 text-blue-800';
            case 'DELIVERED': return 'bg-green-100 text-green-800';
            default: return 'bg-neutral-100 text-neutral-800';
        }
    };

    if (loading) return <div className="p-8 text-center text-neutral-500">Loading Orders...</div>;

    return (
        <div className="p-6">
            <h1 className="text-2xl font-black text-primary mb-2">Order Management</h1>
            <p className="text-neutral-500 mb-8">View and manage incoming orders.</p>

            <div className="space-y-4">
                {orders.length === 0 ? (
                    <div className="p-12 text-center bg-white rounded-2xl shadow-sm border border-neutral-100">
                        <Package size={48} className="mx-auto text-neutral-300 mb-4" />
                        <h3 className="text-lg font-bold text-neutral-500">No Orders Yet</h3>
                    </div>
                ) : (
                    orders.map(order => (
                        <div key={order.id} className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-100 hover:shadow-md transition-shadow">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
                                <div>
                                    <h3 className="font-bold text-lg text-neutral-800">Order #{order.id}</h3>
                                    <p className="text-sm text-neutral-500">
                                        {new Date(order.createdAt).toLocaleDateString()} • {order.items.length} Items
                                    </p>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusColor(order.status)}`}>
                                    {order.status}
                                </span>
                            </div>

                            <div className="border-t border-neutral-100 pt-4 mb-4">
                                <div className="grid md:grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <h4 className="font-bold text-neutral-700 mb-1">Customer</h4>
                                        <p>{order.retailer?.name || 'Guest'}</p>
                                        <p className="text-neutral-500">{order.phone}</p>
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-neutral-700 mb-1">Shipping Address</h4>
                                        <p>{order.shippingAddress || 'No Address Provided'}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-neutral-50 p-4 rounded-xl mb-4">
                                {order.items.map(item => (
                                    <div key={item.id} className="flex justify-between items-center py-1">
                                        <span className="text-sm font-medium text-neutral-700">
                                            {item.quantity}x {item.product?.name || 'Unknown Product'}
                                        </span>
                                        <span className="text-sm font-bold text-neutral-800">₦{item.price.toLocaleString()}</span>
                                    </div>
                                ))}
                                <div className="border-t border-neutral-200 mt-2 pt-2 flex justify-between font-black text-primary">
                                    <span>Total</span>
                                    <span>₦{parseFloat(order.total).toLocaleString()}</span>
                                </div>
                            </div>

                            {/* Actions (Mock - would need API update) */}
                            <div className="flex gap-2 justify-end">
                                <button className="px-4 py-2 text-sm font-bold text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors">
                                    Mark as Shipped
                                </button>
                                <button className="px-4 py-2 text-sm font-bold text-green-600 bg-green-50 rounded-lg hover:bg-green-100 transition-colors">
                                    Mark as Delivered
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default AdminOrders;
