import React, { useState } from 'react';
import { X, Upload, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AddProductForm = ({ onClose, onProductAdded }) => {
    const { token } = useAuth();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        category: 'Vegetables',
        price: '',
        unit: 'kg',
        stock: '',
        isOrganic: false,
    });

    const categories = ['Vegetables', 'Fruits', 'Grains', 'Dairy', 'Meat', 'Other'];

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const response = await fetch('http://localhost:5000/api/products', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                const newProduct = await response.json();
                if (onProductAdded) onProductAdded(newProduct);
                onClose();
            }
        } catch (error) {
            console.error("Error adding product", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center p-6 border-b border-neutral-100">
                    <h2 className="text-xl font-bold text-primary">Add New Product</h2>
                    <button _onClick={onClose} className="p-2 hover:bg-neutral-100 rounded-full text-neutral-500">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-1">Product Name</label>
                        <input
                            required
                            type="text"
                            className="w-full px-4 py-2 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g. Organic Carrots"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 mb-1">Category</label>
                            <select
                                className="w-full px-4 py-2 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none bg-white"
                                value={formData.category}
                                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                            >
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-neutral-700 mb-1">Organic?</label>
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, isOrganic: !formData.isOrganic })}
                                className={`w-full px-4 py-2 rounded-xl border flex items-center justify-center gap-2 transition-colors ${formData.isOrganic ? 'bg-green-100 border-green-200 text-green-700 font-medium' : 'bg-white border-neutral-200 text-neutral-500'}`}
                            >
                                {formData.isOrganic && <Check size={16} />}
                                {formData.isOrganic ? 'Yes, Organic' : 'No'}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div className="col-span-1">
                            <label className="block text-sm font-medium text-neutral-700 mb-1">Price</label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">$</span>
                                <input
                                    required
                                    type="number"
                                    step="0.01"
                                    className="w-full pl-7 pr-4 py-2 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                                    value={formData.price}
                                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="col-span-1">
                            <label className="block text-sm font-medium text-neutral-700 mb-1">Unit</label>
                            <input
                                required
                                type="text"
                                className="w-full px-4 py-2 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                                value={formData.unit}
                                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                placeholder="kg, lb, bunch"
                            />
                        </div>
                        <div className="col-span-1">
                            <label className="block text-sm font-medium text-neutral-700 mb-1">Stock</label>
                            <input
                                required
                                type="number"
                                className="w-full px-4 py-2 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                                value={formData.stock}
                                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-1">Description</label>
                        <textarea
                            className="w-full px-4 py-2 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                            rows="3"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        ></textarea>
                    </div>

                    <div className="border border-dashed border-neutral-300 rounded-xl p-6 flex flex-col items-center justify-center text-neutral-400 bg-neutral-50 hover:bg-neutral-100 transition-colors cursor-pointer">
                        <Upload size={24} className="mb-2" />
                        <span className="text-sm">Click to upload images (Demo)</span>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-light transition-colors shadow-lg shadow-primary/20 disabled:opacity-50"
                    >
                        {loading ? 'Adding...' : 'Add Product'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AddProductForm;
