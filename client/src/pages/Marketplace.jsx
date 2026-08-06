import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { Search, ShoppingCart, Plus } from 'lucide-react';

const ProductCard = ({ product }) => {
    const { addToCart } = useCart();

    return (
        <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-shadow flex flex-col h-full">
            <div className="h-48 bg-neutral-100 relative">
                {/* Image placeholder */}
                {product.isOrganic && (
                    <span className="absolute top-3 left-3 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded">Organic</span>
                )}
            </div>
            <div className="p-4 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                    <div>
                        <h3 className="font-bold text-neutral-800 line-clamp-1">{product.name}</h3>
                        <p className="text-xs text-neutral-500">{product.farmer?.businessName || 'Local Farm'}</p>
                    </div>
                    <span className="font-bold text-primary">₦{Number(product.price).toLocaleString()}</span>
                </div>
                <p className="text-sm text-neutral-600 mb-4 line-clamp-2 flex-1">{product.description || 'Fresh produce directly from the farm.'}</p>

                <button
                    onClick={() => addToCart(product)}
                    className="w-full py-2 bg-white border border-primary text-primary hover:bg-primary hover:text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                    <Plus size={18} />
                    Add to Cart
                </button>
            </div>
        </div>
    );
};

const Marketplace = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await fetch('http://localhost:5000/api/products');
                if (res.ok) {
                    setProducts(await res.json());
                } else {
                    console.error("Failed to fetch products");
                }
            } catch (e) {
                console.error("Error fetching products", e);
            } finally {
                setLoading(false);
            }
        };
        fetchProducts();
    }, []);

    const filtered = products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <div className="min-h-screen bg-neutral-50 px-6 py-12">
            <div className="container mx-auto">
                <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-primary">Marketplace</h1>
                        <p className="text-neutral-500">Discover fresh produce from local farmers.</p>
                    </div>
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={20} />
                        <input
                            className="w-full pl-10 pr-4 py-3 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                            placeholder="Search for vegetables, fruits..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {filtered.map(p => <ProductCard key={p.id} product={p} />)}
                </div>
            </div>
        </div>
    );
};

export default Marketplace;
