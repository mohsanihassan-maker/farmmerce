import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { QrCode, Plus, MapPin, Truck } from 'lucide-react';

const AdminTraceability = () => {
    const { token } = useAuth();
    const [products, setProducts] = useState([]);
    const [batches, setBatches] = useState([]); // In a real app, fetch these
    const [selectedProduct, setSelectedProduct] = useState('');
    const [origin, setOrigin] = useState('');
    const [harvestDate, setHarvestDate] = useState('');
    const [loading, setLoading] = useState(false);
    const [createdBatch, setCreatedBatch] = useState(null);

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const res = await fetch('http://localhost:5000/api/products', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) setProducts(await res.json());
        } catch (error) {
            console.error("Error fetching products", error);
        }
    };

    const handleGenerateBatch = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch('http://localhost:5000/api/trace/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    productId: selectedProduct,
                    origin,
                    harvestDate
                })
            });

            if (res.ok) {
                const data = await res.json();
                setCreatedBatch(data);
                // Ideally add to a 'Recent Batches' list
                setBatches(prev => [data.batch, ...prev]);
                alert('Batch Generated Successfully!');
            } else {
                alert('Failed to generate batch');
            }
        } catch (error) {
            console.error("Error generating batch", error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddEvent = async (batchId, status, location, description) => {
        try {
            const res = await fetch(`http://localhost:5000/api/trace/${batchId}/events`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ status, location, description })
            });
            if (res.ok) {
                alert('Event added!');
            }
        } catch (error) {
            console.error("Error adding event", error);
        }
    };

    return (
        <div className="p-6">
            <h1 className="text-2xl font-black text-primary mb-2">Traceability Management</h1>
            <p className="text-neutral-500 mb-8">Generate QR codes and track product journeys.</p>

            <div className="grid md:grid-cols-2 gap-8">
                {/* Generate Batch Form */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-100">
                    <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
                        <QrCode size={20} /> Generate New Batch
                    </h2>
                    <form onSubmit={handleGenerateBatch} className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-neutral-700 mb-1">Select Product</label>
                            <select
                                value={selectedProduct}
                                onChange={(e) => setSelectedProduct(e.target.value)}
                                className="w-full p-2 border rounded-lg"
                                required
                            >
                                <option value="">-- Choose Product --</option>
                                {products.map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-neutral-700 mb-1">Origin (Farm Location)</label>
                            <input
                                type="text"
                                value={origin}
                                onChange={(e) => setOrigin(e.target.value)}
                                placeholder="e.g. Green Valley Farm, Oyo"
                                className="w-full p-2 border rounded-lg"
                                required
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-neutral-700 mb-1">Harvest Date</label>
                            <input
                                type="date"
                                value={harvestDate}
                                onChange={(e) => setHarvestDate(e.target.value)}
                                className="w-full p-2 border rounded-lg"
                                required
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-primary text-white font-bold py-3 rounded-lg hover:bg-primary-light transition-colors"
                        >
                            {loading ? 'Generating...' : 'Generate Batch & QR Code'}
                        </button>
                    </form>
                </div>

                {/* Batch Result & Preview */}
                <div className="space-y-6">
                    {createdBatch && (
                        <div className="bg-green-50 p-6 rounded-2xl border border-green-100 animate-in fade-in">
                            <h3 className="font-bold text-green-800 mb-2">Batch Created!</h3>
                            <div className="flex flex-col items-center bg-white p-4 rounded-xl border border-dashed border-green-200">
                                <img src={createdBatch.qrImage} alt="QR Code" className="w-48 h-48 mb-2" />
                                <p className="font-mono text-sm bg-neutral-100 px-2 py-1 rounded">{createdBatch.batch.batchCode}</p>
                                <a
                                    href={createdBatch.traceUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-primary text-sm font-bold mt-2 hover:underline"
                                >
                                    Open Trace Link
                                </a>
                            </div>

                            {/* Quick Add Event for this new batch */}
                            <div className="mt-6">
                                <h4 className="font-bold text-sm mb-2">Quick Update</h4>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => handleAddEvent(createdBatch.batch.id, 'IN_TRANSIT', 'Logistics Hub', 'Package left the farm.')}
                                        className="flex-1 bg-white border border-neutral-200 p-2 rounded-lg text-xs font-bold hover:bg-neutral-50"
                                    >
                                        🚚 Set "In Transit"
                                    </button>
                                    <button
                                        onClick={() => handleAddEvent(createdBatch.batch.id, 'DELIVERED', 'Retail Store', 'Delivered to retailer.')}
                                        className="flex-1 bg-white border border-neutral-200 p-2 rounded-lg text-xs font-bold hover:bg-neutral-50"
                                    >
                                        ✅ Set "Delivered"
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {!createdBatch && (
                        <div className="h-full flex items-center justify-center text-neutral-400 bg-neutral-50 rounded-2xl border border-dashed border-neutral-200">
                            <p>Select a product to generate a traceability batch.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminTraceability;
