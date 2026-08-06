import React, { useState, useEffect } from 'react';
import { Plus, Package, DollarSign, Tag, Archive } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const AdminProducts = () => {
    const { token } = useAuth();
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        name: '', description: '', category: '', price: '', unit: '', stock: ''
    });

    const categories = ['Vegetables', 'Fruits', 'Tubers', 'Oils & Spices', 'Meat & Poultry', 'Dairy & Eggs', 'Grains'];

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const res = await fetch('http://localhost:5000/api/products');
            if (res.ok) {
                const data = await res.json();
                setProducts(data);
            }
        } catch (error) {
            console.error("Failed to fetch products", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('http://localhost:5000/api/products', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });

            if (res.ok) {
                alert('Product added successfully!');
                setShowForm(false);
                setFormData({ name: '', description: '', category: '', price: '', unit: '', stock: '' });
                fetchProducts();
            } else {
                const err = await res.json();
                alert(`Error: ${err.message}`);
            }
        } catch (error) {
            console.error("Error adding product", error);
        }
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-black text-primary">Product Management</h1>
                    <p className="text-neutral-500">Manage your farm inventory</p>
                </div>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="flex items-center gap-2 bg-primary text-white px-5 py-2.5 rounded-full font-bold hover:bg-primary-light transition-all shadow-md"
                >
                    {showForm ? 'Cancel' : <><Plus size={20} /> Add Product</>}
                </button>
            </div>

            {showForm && (
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-100 mb-8 animate-in fade-in slide-in-from-top-4">
                    <h3 className="font-bold text-lg mb-4">Add New Product</h3>
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="block text-sm font-bold text-neutral-700 mb-1">Product Name</label>
                            <input name="name" value={formData.name} onChange={handleInputChange} required className="w-full p-2 border rounded-lg" placeholder="e.g. Fresh Tomatoes" />
                        </div>
                        <div className="col-span-2">
                            <label className="block text-sm font-bold text-neutral-700 mb-1">Description</label>
                            <textarea name="description" value={formData.description} onChange={handleInputChange} className="w-full p-2 border rounded-lg" placeholder="Describe your product..." />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-neutral-700 mb-1">Category</label>
                            <select name="category" value={formData.category} onChange={handleInputChange} required className="w-full p-2 border rounded-lg">
                                <option value="">Select Category</option>
                                {categories.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-neutral-700 mb-1">Stock (Quantity)</label>
                            <input type="number" name="stock" value={formData.stock} onChange={handleInputChange} required className="w-full p-2 border rounded-lg" placeholder="e.g. 100" />
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-neutral-700 mb-1">Price</label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">₦</span>
                                <input type="number" name="price" value={formData.price} onChange={handleInputChange} required className="w-full pl-8 p-2 border rounded-lg" placeholder="0.00" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-neutral-700 mb-1">Unit</label>
                            <input name="unit" value={formData.unit} onChange={handleInputChange} required className="w-full p-2 border rounded-lg" placeholder="e.g. Basket, kg, tuber" />
                        </div>
                        <div className="col-span-2 mt-2">
                            <button type="submit" className="w-full bg-secondary text-primary font-bold py-3 rounded-lg hover:bg-secondary/80 transition-colors">
                                Save Product
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-neutral-100 overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-neutral-50 text-neutral-500 font-bold text-sm uppercase">
                        <tr>
                            <th className="p-4">Product</th>
                            <th className="p-4">Category</th>
                            <th className="p-4">Price / Unit</th>
                            <th className="p-4">Stock</th>
                            <th className="p-4">Farmer</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                        {products.length === 0 ? (
                            <tr>
                                <td colSpan="5" className="p-8 text-center text-neutral-400 font-medium">No products found. Add one above!</td>
                            </tr>
                        ) : (
                            products.map(product => (
                                <tr key={product.id} className="hover:bg-neutral-50 transition-colors">
                                    <td className="p-4 font-bold text-neutral-800">{product.name}</td>
                                    <td className="p-4">
                                        <span className="bg-neutral-100 text-neutral-600 px-2 py-1 rounded text-xs font-bold">{product.category}</span>
                                    </td>
                                    <td className="p-4 font-bold text-primary">₦{product.price} <span className="text-neutral-400 text-xs font-normal">/ {product.unit}</span></td>
                                    <td className="p-4 font-medium text-neutral-600">{product.stock}</td>
                                    <td className="p-4 text-sm text-neutral-500">{product.farmer?.businessName || product.farmer?.name || 'Unknown'}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default AdminProducts;
