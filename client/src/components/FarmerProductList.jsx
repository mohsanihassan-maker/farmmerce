import React, { useState, useEffect } from 'react';
import { Plus, Package, Edit, Trash2 } from 'lucide-react';
import AddProductForm from './AddProductForm';
import { useAuth } from '../context/AuthContext';

const ProductCard = ({ product }) => (
    <div className="bg-white rounded-xl border border-neutral-200 overflow-hidden hover:shadow-lg transition-shadow">
        <div className="h-48 bg-neutral-100 flex items-center justify-center relative">
            {product.images?.[0] ? (
                <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
            ) : (
                <Package size={32} className="text-neutral-300" />
            )}
            {product.isOrganic && (
                <span className="absolute top-3 left-3 bg-green-500 text-white text-xs font-bold px-2 py-1 rounded">Organic</span>
            )}
        </div>
        <div className="p-4">
            <h3 className="font-bold text-neutral-800">{product.name}</h3>
            <p className="text-sm text-neutral-500 mb-2">{product.stock} {product.unit} available</p>
            <div className="flex items-center justify-between mt-3">
                <span className="text-lg font-bold text-primary">${Number(product.price).toFixed(2)}</span>
                <div className="flex gap-2">
                    <button className="p-2 hover:bg-neutral-50 rounded-lg text-neutral-500 hover:text-primary">
                        <Edit size={16} />
                    </button>
                </div>
            </div>
        </div>
    </div>
);

const FarmerProductList = () => {
    const { token } = useAuth();
    const [products, setProducts] = useState([]);
    const [showAddForm, setShowAddForm] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await fetch('http://localhost:5000/api/products');
                if (response.ok) {
                    const data = await response.json();
                    setProducts(data);
                } else {
                    // Fallback mock data if server empty
                    setProducts([
                        { id: 1, name: "Organic Kale", price: 2.40, stock: 150, unit: "bunch", isOrganic: true, images: [] },
                        { id: 2, name: "Red Potatoes", price: 1.20, stock: 500, unit: "kg", isOrganic: false, images: [] },
                    ]);
                }
            } catch (e) {
                console.log("Using mock data due to connection error");
                setProducts([
                    { id: 1, name: "Organic Kale", price: 2.40, stock: 150, unit: "bunch", isOrganic: true, images: [] },
                    { id: 2, name: "Red Potatoes", price: 1.20, stock: 500, unit: "kg", isOrganic: false, images: [] },
                ]);
            } finally {
                setLoading(false);
            }
        };
        fetchProducts();
    }, []);

    const handleProductAdded = (newProduct) => {
        setProducts([newProduct, ...products]);
        setShowAddForm(false);
    };

    return (
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-neutral-100 mt-8">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-primary">Your Products</h2>
                    <p className="text-neutral-500">Manage inventory and listings.</p>
                </div>
                <button
                    onClick={() => setShowAddForm(true)}
                    className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl hover:bg-primary-light transition-colors shadow-lg shadow-primary/20"
                >
                    <Plus size={20} />
                    <span>Add New Product</span>
                </button>
            </div>

            <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6">
                {products.map(p => <ProductCard key={p.id} product={p} />)}
            </div>

            {showAddForm && (
                <AddProductForm
                    onClose={() => setShowAddForm(false)}
                    onProductAdded={handleProductAdded}
                />
            )}
        </div>
    );
};

export default FarmerProductList;
