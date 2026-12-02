import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Sprout, ChevronDown, X, RotateCcw } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useCart } from '../context/CartContext';
import { motion, AnimatePresence } from 'framer-motion';
import { API_URL } from '../config';

export default function Marketplace() {
    const [searchParams] = useSearchParams();
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const { addToCart } = useCart();
    const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '');
    const [debouncedSearch, setDebouncedSearch] = useState(() => searchParams.get('search') || '');
    const [category, setCategory] = useState(() => searchParams.get('category') || 'All');
    const [categories, setCategories] = useState<string[]>([
        'All',
        'Vegetables',
        'Fruits',
        'Grains',
        'Agricultural Inputs',
        'Livestock',
    ]);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [sort, setSort] = useState('newest');
    const [showFilters, setShowFilters] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Sync URL searchParams when navigating from Hero or Navbar
    useEffect(() => {
        const urlSearch = searchParams.get('search');
        const urlCat = searchParams.get('category');
        if (urlSearch !== null) {
            setSearchTerm(urlSearch);
            setDebouncedSearch(urlSearch);
        }
        if (urlCat !== null) {
            setCategory(urlCat);
        }
    }, [searchParams]);

    // Debounce search input (400ms)
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => setDebouncedSearch(searchTerm), 400);
        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [searchTerm]);

    // Fetch categories once
    useEffect(() => {
        fetch(`${API_URL}/categories`)
            .then((res) => {
                if (!res.ok) throw new Error();
                return res.json();
            })
            .then((data) => {
                if (Array.isArray(data)) {
                    setCategories((current) => [
                        ...new Set([...current, ...data.map((c: { name: string }) => c.name)]),
                    ]);
                }
            })
            .catch(() => {});
    }, []);

    // Fetch products whenever filters change
    useEffect(() => {
        setLoading(true);
        setError('');
        setProducts([]);
        const controller = new AbortController();
        let active = true;
        const timeout = window.setTimeout(() => controller.abort(), 12000);
        const params = new URLSearchParams();
        if (debouncedSearch) params.set('search', debouncedSearch);
        if (category !== 'All') params.set('category', category);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (sort !== 'newest') params.set('sort', sort === 'Price: Low–High' ? 'price_asc' : 'price_desc');

        fetch(`${API_URL}/products?${params.toString()}`, { signal: controller.signal })
            .then((res) => {
                if (!res.ok) throw new Error();
                return res.json();
            })
            .then((data) => {
                if (!Array.isArray(data)) throw new Error();
                if (active) setProducts(data);
            })
            .catch(() => {
                if (active) setError('We couldn’t load the catalogue. Please try again shortly.');
            })
            .finally(() => {
                clearTimeout(timeout);
                if (active) setLoading(false);
            });
        return () => {
            active = false;
            clearTimeout(timeout);
            controller.abort();
        };
    }, [debouncedSearch, category, minPrice, maxPrice, sort, retry]);

    const handleAddToCart = (productId: number) => {
        const product = products.find((p: any) => p.id === productId);
        if (product) addToCart(product);
    };

    const resetFilters = () => {
        setMinPrice('');
        setMaxPrice('');
        setSort('newest');
        setSearchTerm('');
        setCategory('All');
    };

    const sortOptions = ['newest', 'Price: Low–High', 'Price: High–Low'];
    const hasActiveFilters = Boolean(minPrice || maxPrice || sort !== 'newest' || searchTerm || category !== 'All');

    return (
        <div className="brand-marketplace bg-[#FAF8F5] min-h-screen font-sans flex flex-col">
            <Navbar />

            {/* Header / Banner */}
            <section className="marketplace-banner bg-brand-dark pt-24 sm:pt-28 pb-14 relative overflow-hidden">
                <div className="absolute inset-0 opacity-[0.05] pointer-events-none">
                    <div aria-hidden="true" className="brand-seed-pattern" />
                </div>

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                        <div>
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-brand-light text-xs font-bold mb-3 border border-brand-light/20"
                            >
                                <Sprout size={13} />
                                <span>Direct &amp; Partner Farm Catalogue</span>
                            </motion.div>
                            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-2">
                                Marketplace
                            </h1>
                            <p className="text-white/70 text-sm sm:text-base max-w-xl leading-relaxed">
                                Browse fresh produce, agricultural inputs, and livestock from Farmmerce Direct and independent sellers.
                            </p>
                        </div>

                        {/* Search + Filter Trigger */}
                        <div className="w-full lg:w-auto flex flex-col sm:flex-row gap-2.5 min-w-0 lg:min-w-[420px]">
                            <div className="relative flex-1">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-dark/45 pointer-events-none" />
                                <input
                                    className="block w-full pl-10 pr-9 py-3 rounded-xl bg-white text-brand-dark placeholder:text-brand-dark/45 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand-light shadow-sm"
                                    aria-label="Search marketplace"
                                    placeholder="Search produce, inputs, livestock, or farm…"
                                    type="search"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchTerm('')}
                                        aria-label="Clear search"
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-dark/40 hover:text-brand-dark"
                                    >
                                        <X size={15} />
                                    </button>
                                )}
                            </div>
                            <button
                                type="button"
                                aria-label="Toggle price and sort filters"
                                aria-expanded={showFilters}
                                onClick={() => setShowFilters(!showFilters)}
                                className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border font-extrabold text-xs uppercase tracking-wider transition-all cursor-pointer ${
                                    showFilters
                                        ? 'bg-brand-light text-brand-dark border-brand-light'
                                        : 'bg-white/10 text-white border-white/20 hover:bg-white/15'
                                }`}
                            >
                                <SlidersHorizontal size={16} />
                                <span>Filters</span>
                            </button>
                        </div>
                    </div>

                    {/* Expandable Price & Sort Row */}
                    <AnimatePresence>
                        {showFilters && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden mt-5 pt-5 border-t border-white/10"
                            >
                                <div className="flex flex-wrap items-center gap-3">
                                    <div className="flex items-center gap-2 bg-white rounded-xl px-3.5 py-2.5 border border-brand-dark/25 shadow-2xs">
                                        <label htmlFor="mkt-min-price" className="text-xs text-brand-dark/70 font-bold">
                                            Min ₦
                                        </label>
                                        <input
                                            id="mkt-min-price"
                                            type="number"
                                            placeholder="0"
                                            value={minPrice}
                                            onChange={(e) => setMinPrice(e.target.value)}
                                            className="w-20 bg-transparent text-brand-dark text-sm font-semibold focus:outline-none placeholder:text-brand-dark/35"
                                        />
                                    </div>
                                    <div className="flex items-center gap-2 bg-white rounded-xl px-3.5 py-2.5 border border-brand-dark/25 shadow-2xs">
                                        <label htmlFor="mkt-max-price" className="text-xs text-brand-dark/70 font-bold">
                                            Max ₦
                                        </label>
                                        <input
                                            id="mkt-max-price"
                                            type="number"
                                            placeholder="99999"
                                            value={maxPrice}
                                            onChange={(e) => setMaxPrice(e.target.value)}
                                            className="w-20 bg-transparent text-brand-dark text-sm font-semibold focus:outline-none placeholder:text-brand-dark/35"
                                        />
                                    </div>
                                    <div className="relative flex items-center gap-2 bg-white rounded-xl px-3.5 py-2.5 border border-brand-dark/25 shadow-2xs">
                                        <label htmlFor="mkt-sort" className="text-xs text-brand-dark/70 font-bold">
                                            Sort:
                                        </label>
                                        <select
                                            id="mkt-sort"
                                            value={sort}
                                            onChange={(e) => setSort(e.target.value)}
                                            className="bg-transparent text-brand-dark text-sm font-semibold focus:outline-none appearance-none pr-6 cursor-pointer"
                                        >
                                            {sortOptions.map((o) => (
                                                <option key={o} value={o} className="text-brand-dark">
                                                    {o === 'newest' ? 'Newest Harvests' : o}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown
                                            size={14}
                                            className="text-brand-dark/50 absolute right-2.5 pointer-events-none"
                                        />
                                    </div>
                                    {hasActiveFilters && (
                                        <button
                                            type="button"
                                            onClick={resetFilters}
                                            className="marketplace-reset-btn inline-flex items-center gap-1.5 text-xs bg-white text-brand-dark border border-brand-dark/25 hover:bg-brand-light/40 rounded-xl transition-colors font-extrabold px-3.5 py-2.5 cursor-pointer"
                                        >
                                            <RotateCcw size={13} />
                                            <span>Reset all</span>
                                        </button>
                                    )}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </section>

            {/* Main Content */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-16 -mt-6 relative z-20">
                {/* Elevated Category Filter Bar */}
                <div className="bg-white p-2 sm:p-2.5 rounded-2xl shadow-[0_12px_32px_-12px_rgba(1,63,49,0.12)] border border-brand-dark/10 flex items-center justify-between gap-3 mb-8">
                    <div
                        role="tablist"
                        aria-label="Marketplace categories"
                        className="flex overflow-x-auto no-scrollbar gap-1.5 flex-1 py-0.5"
                    >
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                role="tab"
                                aria-selected={category === cat}
                                type="button"
                                onClick={() => setCategory(cat)}
                                className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                                    category === cat
                                        ? 'bg-brand-dark text-brand-light shadow-xs'
                                        : 'bg-transparent text-brand-dark/65 hover:bg-[#FAF8F5] hover:text-brand-dark'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {!loading && !error && (
                        <span className="hidden md:inline-block text-xs font-bold text-brand-dark/50 px-3 shrink-0">
                            {products.length} {products.length === 1 ? 'item' : 'items'}
                        </span>
                    )}
                </div>

                {error ? (
                    <div
                        role="alert"
                        className="bg-white border border-brand-dark/10 rounded-3xl p-10 text-center max-w-lg mx-auto my-8 shadow-xs"
                    >
                        <h2 className="text-xl font-extrabold text-brand-dark">Catalogue unavailable</h2>
                        <p className="mt-2 text-sm text-brand-dark/65">{error}</p>
                        <button
                            type="button"
                            onClick={() => setRetry((value) => value + 1)}
                            className="mt-5 bg-brand-dark text-brand-light px-6 py-3 rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-colors cursor-pointer"
                        >
                            Try again
                        </button>
                    </div>
                ) : loading ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
                        {[...Array(10)].map((_, i) => (
                            <div
                                key={i}
                                className="bg-white rounded-2xl border border-brand-dark/5 overflow-hidden animate-pulse p-3 space-y-3"
                            >
                                <div className="h-36 bg-[#F3F6F3] rounded-xl" />
                                <div className="space-y-2">
                                    <div className="h-3 bg-[#F3F6F3] rounded w-1/2" />
                                    <div className="h-4 bg-[#F3F6F3] rounded w-3/4" />
                                    <div className="h-8 bg-[#F3F6F3] rounded-xl w-full" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : products.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5">
                        {products.map((product: any) => (
                            <ProductCard key={product.id} product={product} onAddToCart={handleAddToCart} />
                        ))}
                    </div>
                ) : (
                    <div className="bg-white rounded-3xl border border-brand-dark/10 py-16 px-4 text-center max-w-lg mx-auto my-4">
                        <div className="mx-auto h-16 w-16 bg-[#FAF8F5] rounded-2xl flex items-center justify-center mb-4 border border-brand-dark/10">
                            <Search className="h-7 w-7 text-brand-dark/40" />
                        </div>
                        <h3 className="text-lg font-extrabold text-brand-dark">No products found</h3>
                        <p className="text-xs sm:text-sm text-brand-dark/60 mt-1">
                            Try adjusting your search terms, price range, or selected category.
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="mt-5 px-5 py-2.5 bg-brand-dark text-brand-light rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all cursor-pointer"
                            >
                                Clear All Filters
                            </button>
                        )}
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
}
