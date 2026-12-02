import { useState, useEffect } from 'react';
import { Plus, Image as ImageIcon } from 'lucide-react';
import { API_URL } from '../config';

interface ProductFormProps {
    onSubmit: (data: any) => void;
    onCancel?: () => void;
}

export default function ProductForm({ onSubmit, onCancel }: ProductFormProps) {
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        unit: 'kg',
        stock: '',
        category: 'Vegetables',
        availableFrom: '',
        imageUrl: ''
    });

    const [categories, setCategories] = useState<any[]>([]);

    useEffect(() => {
        fetch(`${API_URL}/categories`)
            .then(res => res.json())
            .then(data => {
                setCategories(data);
                if (data.length > 0 && !formData.category) {
                    setFormData(prev => ({ ...prev, category: data[0].name }));
                }
            });
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit(formData);
        // Reset form or handle close if needed
        setFormData({
            name: '',
            description: '',
            price: '',
            unit: 'kg',
            stock: '',
            category: 'Vegetables',
            availableFrom: '',
        imageUrl: ''
        });
    };

    return (
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6 bg-white">
            <div className="grid grid-cols-1 gap-y-5 gap-x-5 sm:grid-cols-6">
                <div className="sm:col-span-4">
                    <label htmlFor="name" className="block text-[11px] font-bold uppercase tracking-wider text-brand-dark/60 mb-1.5">
                        Product Name
                    </label>
                    <input
                        type="text"
                        name="name"
                        id="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                        placeholder="e.g. Organic Plum Tomatoes"
                        className="block w-full text-sm font-semibold text-brand-dark bg-[#FAF8F5] border border-brand-dark/15 rounded-xl px-4 py-3 focus:bg-white focus:border-brand-dark focus:outline-none transition-colors"
                    />
                </div>

                <div className="sm:col-span-2">
                    <label htmlFor="category" className="block text-[11px] font-bold uppercase tracking-wider text-brand-dark/60 mb-1.5">
                        Category
                    </label>
                    <select
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        className="block w-full text-sm font-semibold text-brand-dark bg-[#FAF8F5] border border-brand-dark/15 rounded-xl px-4 py-3 focus:bg-white focus:border-brand-dark focus:outline-none transition-colors"
                    >
                        {categories.map(cat => (
                            <option key={cat.id} value={cat.name}>{cat.name}</option>
                        ))}
                        {categories.length === 0 && <option>Vegetables</option>}
                    </select>
                </div>

                <div className="sm:col-span-6"><label htmlFor="product-available-from" className="block text-xs font-bold text-brand-dark/60 mb-2">Expected available from (optional)</label><input id="product-available-from" name="availableFrom" type="date" value={formData.availableFrom} onChange={handleChange} className="px-4 py-3 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl"/><p className="text-xs text-brand-dark/55 mt-2">Use this for products expected on a later date. Delivery is scheduled separately for each order.</p></div>
                <div className="sm:col-span-6">
                    <label htmlFor="description" className="block text-[11px] font-bold uppercase tracking-wider text-brand-dark/60 mb-1.5">
                        Description & Harvest Notes
                    </label>
                    <textarea
                        id="description"
                        name="description"
                        rows={3}
                        value={formData.description}
                        onChange={handleChange}
                        placeholder="Describe freshness, grade, or cultivation details..."
                        className="block w-full text-sm font-medium text-brand-dark bg-[#FAF8F5] border border-brand-dark/15 rounded-xl px-4 py-3 focus:bg-white focus:border-brand-dark focus:outline-none transition-colors resize-none"
                    />
                </div>

                <div className="sm:col-span-2">
                    <label htmlFor="price" className="block text-[11px] font-bold uppercase tracking-wider text-brand-dark/60 mb-1.5">
                        Unit Price (₦)
                    </label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                            <span className="text-brand-dark/45 font-bold text-sm">₦</span>
                        </div>
                        <input
                            type="number"
                            name="price"
                            id="price"
                            value={formData.price}
                            onChange={handleChange}
                            required
                            className="block w-full pl-8 pr-4 py-3 text-sm font-bold text-brand-dark bg-[#FAF8F5] border border-brand-dark/15 rounded-xl focus:bg-white focus:border-brand-dark focus:outline-none transition-colors"
                            placeholder="0.00"
                        />
                    </div>
                </div>

                <div className="sm:col-span-2">
                    <label htmlFor="unit" className="block text-[11px] font-bold uppercase tracking-wider text-brand-dark/60 mb-1.5">
                        Unit Measure
                    </label>
                    <input
                        type="text"
                        name="unit"
                        id="unit"
                        value={formData.unit}
                        onChange={handleChange}
                        required
                        className="block w-full text-sm font-semibold text-brand-dark bg-[#FAF8F5] border border-brand-dark/15 rounded-xl px-4 py-3 focus:bg-white focus:border-brand-dark focus:outline-none transition-colors"
                        placeholder="kg, basket, crate, bunch"
                    />
                </div>

                <div className="sm:col-span-2">
                    <label htmlFor="stock" className="block text-[11px] font-bold uppercase tracking-wider text-brand-dark/60 mb-1.5">
                        Available Stock Qty
                    </label>
                    <input
                        type="number"
                        name="stock"
                        id="stock"
                        value={formData.stock}
                        onChange={handleChange}
                        required
                        placeholder="0"
                        className="block w-full text-sm font-bold text-brand-dark bg-[#FAF8F5] border border-brand-dark/15 rounded-xl px-4 py-3 focus:bg-white focus:border-brand-dark focus:outline-none transition-colors"
                    />
                </div>

                <div className="sm:col-span-6">
                    <label htmlFor="imageUrl" className="block text-[11px] font-bold uppercase tracking-wider text-brand-dark/60 mb-1.5">
                        Product Image URL
                    </label>
                    <div className="flex rounded-xl overflow-hidden border border-brand-dark/15 bg-[#FAF8F5] focus-within:bg-white focus-within:border-brand-dark transition-colors">
                        <input
                            type="text"
                            name="imageUrl"
                            id="imageUrl"
                            value={formData.imageUrl}
                            onChange={handleChange}
                            className="flex-1 block w-full min-w-0 text-sm font-medium text-brand-dark bg-transparent px-4 py-3 focus:outline-none"
                            placeholder="https://images.unsplash.com/..."
                        />
                        <span className="inline-flex items-center px-4 border-l border-brand-dark/10 bg-[#F3F6F3] text-brand-dark/50 text-sm">
                            <ImageIcon className="h-4 w-4" />
                        </span>
                    </div>
                </div>
            </div>

            <div className="pt-4 border-t border-brand-dark/8 flex items-center justify-end gap-3">
                {onCancel && (
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-5 py-2.5 border border-brand-dark/15 rounded-xl text-xs font-bold text-brand-dark/70 hover:bg-[#FAF8F5] transition-colors"
                    >
                        Cancel
                    </button>
                )}
                <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-6 rounded-xl text-xs font-bold text-brand-light bg-brand-dark hover:bg-brand-green hover:text-white transition-all shadow-sm"
                >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Publish Product
                </button>
            </div>
        </form>
    );
}
