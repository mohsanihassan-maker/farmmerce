import SeedMark from './SeedMark';
import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Search, ShoppingBag, X, Sprout, Layers } from 'lucide-react';
import ProductCard from './ProductCard';
import { API_URL } from '../config';
import { supabase } from '../supabase';
import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';

const CATEGORY_EMOJIS: Record<string, string> = {
    All: '🧺',
    Vegetables: '🥦',
    Fruits: '🍊',
    Grains: '🌾',
    Tubers: '🥔',
    Livestock: '🐄',
    'Eggs & Dairy': '🥚',
    Oils: '🫙',
    Spices: '🌶️',
    Herbs: '🌿',
};

export default function MarketplaceShowcase() {
    const { addToCart } = useCart();
    const [allProducts, setAllProducts] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [categories, setCategories] = useState<string[]>(['All']);
    const [activeCategory, setActiveCategory] = useState('All');
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [showAll, setShowAll] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Debounce search
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => setDebouncedSearch(search), 350);
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [search]);

    // Fetch products once
    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const res = await fetch(`${API_URL}/products?limit=24&sort=newest`);
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        setAllProducts(data);
                        const cats = [
                            'All',
                            ...(Array.from(new Set(data.map((p: any) => p.categoryName).filter(Boolean))) as string[]),
                        ];
                        setCategories(cats);
                    }
                }
            } catch {
                // Handled by empty state
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    // Filter locally
    useEffect(() => {
        let filtered = allProducts;
        if (activeCategory !== 'All') {
            filtered = filtered.filter((p) => p.categoryName === activeCategory);
        }
        if (debouncedSearch.trim()) {
            const q = debouncedSearch.toLowerCase();
            filtered = filtered.filter(
                (p) =>
                    p.name?.toLowerCase().includes(q) ||
                    p.categoryName?.toLowerCase().includes(q) ||
                    p.farmer?.name?.toLowerCase().includes(q)
            );
        }
        setProducts(filtered);
        setShowAll(false);
    }, [allProducts, activeCategory, debouncedSearch]);

    const handleAddToCart = (id: number) => {
        const product = allProducts.find((p: any) => p.id === id);
        if (product) addToCart(product);
    };

    const displayed = showAll ? products : products.slice(0, 12);

    return (
        <section className="brand-showcase bg-[#FAF8F5] py-12 sm:py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* ── Section Header ── */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
                    <div>
                        <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-brand-green mb-1.5">
                            <Sprout size={14} />
                            <span>The open market</span>
                        </div>
                        <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-brand-dark tracking-tight leading-tight">
                            Find your everyday good.
                        </h2>
                        <p className="text-xs sm:text-sm text-brand-dark/60 mt-1">
                            Shop individual items from Farmmerce Direct and independent partner farms.
                        </p>
                    </div>

                    <Link
                        to="/market"
                        className="inline-flex items-center gap-2 px-5 py-3 bg-brand-dark text-brand-light rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all group shadow-sm shrink-0 self-start sm:self-auto"
                    >
                        <span>Full Marketplace</span>
                        <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                    </Link>
                </div>

                {/* ── Search + Category Filter Bar ── */}
                <div className="showcase-filterbar bg-white p-3 sm:p-4 rounded-2xl border border-brand-dark/10 shadow-sm flex flex-col md:flex-row gap-3 mb-8">
                    {/* Search Input */}
                    <div className="relative md:w-72 lg:w-80 shrink-0">
                        <Search
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-dark/40 pointer-events-none"
                        />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Filter by item, category, or farm…"
                            aria-label="Filter showcased products"
                            className="w-full pl-10 pr-8 py-2.5 bg-[#FAF8F5] border border-brand-dark/10 rounded-xl text-xs sm:text-sm font-semibold text-brand-dark placeholder:text-brand-dark/40 focus:outline-none focus:border-brand-green focus:bg-white transition-all"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                aria-label="Clear filter"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-dark/40 hover:text-brand-dark"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    {/* Category Pills — horizontal scroll on mobile */}
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar flex-1 py-0.5">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setActiveCategory(cat)}
                                className={`flex-shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap border cursor-pointer ${
                                    activeCategory === cat
                                        ? 'bg-brand-dark text-brand-light border-brand-dark shadow-sm'
                                        : 'bg-[#FAF8F5] text-brand-dark/70 border-brand-dark/10 hover:border-brand-dark/30 hover:text-brand-dark'
                                }`}
                            >
                                <span>{CATEGORY_EMOJIS[cat] || '🌱'}</span>
                                <span>{cat}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* ── Product Grid ── */}
                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-7">
                        {[...Array(12)].map((_, i) => (
                            <div
                                key={i}
                                className="bg-white rounded-2xl border border-brand-dark/5 h-64 p-3 flex flex-col justify-between animate-pulse"
                            >
                                <div className="h-32 bg-[#F3F6F3] rounded-xl" />
                                <div className="space-y-2">
                                    <div className="h-3 w-1/2 bg-[#F3F6F3] rounded" />
                                    <div className="h-4 w-3/4 bg-[#F3F6F3] rounded" />
                                    <div className="h-7 w-full bg-[#F3F6F3] rounded-lg" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : products.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="py-16 px-4 text-center bg-white rounded-3xl border border-brand-dark/10"
                    >
                        <ShoppingBag className="w-12 h-12 text-brand-dark/20 mx-auto mb-3" />
                        <p className="text-lg font-extrabold text-brand-dark">
                            {debouncedSearch
                                ? `No matching items for "${debouncedSearch}"`
                                : 'No products in this filter right now'}
                        </p>
                        <p className="text-xs sm:text-sm text-brand-dark/55 font-medium mt-1">
                            {debouncedSearch
                                ? 'Try clearing your search or switching categories.'
                                : 'Explore all categories in the full marketplace.'}
                        </p>
                        {(debouncedSearch || activeCategory !== 'All') && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setActiveCategory('All');
                                }}
                                className="mt-4 px-5 py-2.5 bg-brand-dark text-brand-light rounded-xl text-xs font-extrabold hover:bg-brand-green hover:text-white transition-all"
                            >
                                Reset Filters
                            </button>
                        )}
                    </motion.div>
                ) : (
                    <>
                        <motion.div
                            layout
                            className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-7"
                        >
                            <AnimatePresence mode="popLayout">
                                {displayed.map((product, i) => (
                                    <motion.div
                                        key={product.id}
                                        layout
                                        initial={{ opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, scale: 0.95 }}
                                        transition={{ duration: 0.22, delay: i * 0.02 }}
                                        className="h-full"
                                    >
                                        <ProductCard product={product} onAddToCart={handleAddToCart} />
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </motion.div>

                        {/* Show more / View all */}
                        {!showAll && products.length > 12 && (
                            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowAll(true)}
                                    className="px-6 py-3 bg-white border border-brand-dark/20 text-brand-dark rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-dark hover:text-brand-light transition-all cursor-pointer"
                                >
                                    Show {products.length - 12} More Products
                                </button>
                                <Link
                                    to="/market"
                                    className="inline-flex items-center gap-2 px-6 py-3 bg-brand-dark text-brand-light rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all group"
                                >
                                    <span>View All in Marketplace</span>
                                    <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                                </Link>
                            </div>
                        )}

                        {showAll && (
                            <div className="mt-8 text-center">
                                <Link
                                    to="/market"
                                    className="inline-flex items-center gap-2 px-6 py-3 bg-brand-dark text-brand-light rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all group"
                                >
                                    <span>Open Full Marketplace</span>
                                    <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                                </Link>
                            </div>
                        )}
                    </>
                )}

                {/* ── Category Quick Tiles (Fresh Produce, Agricultural Inputs, Livestock) ── */}
                <div className="mt-14 pt-10 border-t border-brand-dark/10">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                        <div className="flex items-center gap-2">
                            <Layers size={15} className="text-brand-green" />
                            <h3 className="text-xs font-extrabold uppercase tracking-wider text-brand-dark/70">
                                Browse by Market Category
                            </h3>
                        </div>
                        <span className="text-xs text-brand-dark/50 font-medium">
                            Fresh Produce • Agricultural Inputs • Livestock
                        </span>
                    </div>
                    <div className="category-quick-grid grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        {[
                            { name: 'Vegetables', segment: 'Fresh Produce', emoji: '🥦' },
                            { name: 'Fruits', segment: 'Fresh Produce', emoji: '🍊' },
                            { name: 'Grains', segment: 'Staples & Tubers', emoji: '🌾' },
                            { name: 'Livestock', segment: 'Poultry & Meat', emoji: '🐄' },
                            { name: 'Eggs & Dairy', segment: 'Farm Protein', emoji: '🥚' },
                            { name: 'Herbs', segment: 'Fresh Culinary Herbs', emoji: '🌿' },
                        ].map((cat) => (
                            <Link
                                key={cat.name}
                                to={`/market?category=${encodeURIComponent(cat.name)}`}
                                className="category-quick-card group bg-white hover:bg-brand-dark text-brand-dark hover:text-white p-4 rounded-2xl border border-brand-dark/10 hover:border-brand-dark transition-all duration-200 flex flex-col justify-between gap-3 shadow-xs hover:shadow-md"
                            >
                                <div className="flex items-center justify-between">
                                    <SeedMark className="category-seed" />
                                    <ArrowRight
                                        size={14}
                                        className="text-brand-dark/30 group-hover:text-brand-light group-hover:translate-x-0.5 transition-all"
                                    />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-brand-dark/45 group-hover:text-brand-light/80">
                                        {cat.segment}
                                    </p>
                                    <p className="text-sm font-extrabold tracking-tight">{cat.name}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
