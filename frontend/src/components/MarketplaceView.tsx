import { useState, useEffect, useRef } from 'react';
import { Search, SlidersHorizontal, ChevronDown, X, RotateCcw } from 'lucide-react';
import ProductCard from './ProductCard';
import { useCart } from '../context/CartContext';
import { motion, AnimatePresence } from 'framer-motion';
import { API_URL } from '../config';
import { supabase } from '../supabase';
import { DataState } from './workspace/Overview';

export type MarketSegment = 'all' | 'produce' | 'inputs' | 'livestock';
const segmentCategories: Record<Exclude<MarketSegment,'all'>, string[]> = {
    produce: ['vegetables','fruits','grains','tubers','oils','spices','herbs','bundles','fresh produce'],
    inputs: ['inputs','agricultural inputs','seeds','fertilizers','fertilisers','crop protection','farm tools','animal feed'],
    livestock: ['livestock','eggs & dairy','poultry','fish','meat','protein']
};
export default function MarketplaceView({ initialSearch = '', initialSegment = 'all' }: { initialSearch?: string; initialSegment?: MarketSegment }) {
    const [segment, setSegment] = useState<MarketSegment>(initialSegment);
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [revision, setRevision] = useState(0);
    const { addToCart } = useCart();
    const [searchTerm, setSearchTerm] = useState(initialSearch);
    const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
    const [category, setCategory] = useState('All');
    const [categories, setCategories] = useState<string[]>(['All']);
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [sort, setSort] = useState('newest');
    const [showFilters, setShowFilters] = useState(false);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
                if (Array.isArray(data) && data.length > 0) {
                    setCategories(['All', ...data.map((c: any) => c.name)]);
                } else {
                    throw new Error('Empty');
                }
            })
            .catch(async () => {
                const { data } = await supabase.from('Category').select('*');
                if (data) {
                    setCategories(['All', ...data.map((c: any) => c.name)]);
                }
            });
    }, []);

    // A successful empty response is a real empty result. Failed or superseded
    // requests must not display products left over from a previous filter.
    useEffect(() => {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);
        let current = true;
        setLoading(true); setError(''); setProducts([]);
        const params = new URLSearchParams();
        if (debouncedSearch) params.set('search', debouncedSearch);
        if (category !== 'All') params.set('category', category);
        if (minPrice) params.set('minPrice', minPrice);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (sort !== 'newest') params.set('sort', sort === 'Price: Low–High' ? 'price_asc' : 'price_desc');
        fetch(`${API_URL}/products?${params}`, { signal: controller.signal }).then(async response => {
            const data = await response.json();
            if (!response.ok || !Array.isArray(data)) throw new Error('The catalogue could not be loaded.');
            if (current) setProducts(data);
        }).catch(error => {if(current)setError(error.name === 'AbortError' ? 'The catalogue request timed out. Please retry.' : error.message);})
        .finally(() => {clearTimeout(timeout);if(current)setLoading(false);});
        return () => {current=false;clearTimeout(timeout);controller.abort();};
    }, [debouncedSearch, category, minPrice, maxPrice, sort, revision]);

    const handleAddToCart = (productId: number) => {
        const product = products.find((p: any) => p.id === productId);
        if (product) addToCart(product);
    };

    const visibleProducts = segment === 'all' ? products : products.filter(product => segmentCategories[segment].includes((product.categoryName || '').toLowerCase().trim()));
    const sortOptions = ['newest', 'Price: Low–High', 'Price: High–Low'];

    return (
        <div className="space-y-6">
            <div className="ws-market-segments" aria-label="Marketplace segments">{([['all','All listings'],['produce','Fresh produce'],['inputs','Agricultural inputs'],['livestock','Livestock & protein']] as [MarketSegment,string][]).map(([value,label]) => <button type="button" key={value} aria-pressed={segment === value} onClick={() => {setSegment(value);setCategory('All');}}>{label}</button>)}</div>
            {/* Search + Filter Header */}
            <div className="bg-brand-dark p-6 sm:p-8 rounded-3xl relative overflow-hidden shadow-lg">
                <div className="absolute inset-0 opacity-[0.05] pointer-events-none">
                    <div aria-hidden="true" className="brand-seed-pattern" />
                </div>

                <div className="relative z-10">
                    <div className="flex flex-col md:flex-row justify-between md:items-center gap-5">
                        <div>
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-light">
                                Direct &amp; Partner Supply
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-0.5">
                                Marketplace Catalogue
                            </h2>
                            <p className="text-white/65 text-xs sm:text-sm mt-1">
                                Browse fresh produce, agricultural inputs, and livestock
                            </p>
                        </div>

                        <div className="w-full md:w-auto flex gap-2.5 min-w-0 md:min-w-[340px]">
                            <div className="relative flex-1">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-dark/45 pointer-events-none" />
                                <input
                                    className="w-full pl-10 pr-8 py-3 bg-white rounded-xl text-brand-dark placeholder:text-brand-dark/45 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-light transition-all text-xs sm:text-sm"
                                    placeholder="Search fresh produce…"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchTerm('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-brand-dark/40 hover:text-brand-dark"
                                    >
                                        <X size={14} />
                                    </button>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowFilters(!showFilters)}
                                aria-label="Toggle filters"
                                className={`px-3.5 py-3 rounded-xl border transition-all flex items-center gap-1.5 text-xs font-extrabold cursor-pointer ${
                                    showFilters
                                        ? 'bg-brand-light text-brand-dark border-brand-light'
                                        : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                                }`}
                            >
                                <SlidersHorizontal size={16} />
                                <span className="hidden sm:inline">Filters</span>
                            </button>
                        </div>
                    </div>

                    <AnimatePresence>
                        {showFilters && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden mt-5 pt-5 border-t border-white/10"
                            >
                                <div className="flex flex-wrap items-center gap-3">
                                    <div className="flex items-center gap-2 bg-white/10 rounded-xl px-3.5 py-2 border border-white/15">
                                        <span className="text-[11px] text-white/70 font-bold">Price (₦):</span>
                                        <input
                                            type="number"
                                            placeholder="Min"
                                            value={minPrice}
                                            onChange={(e) => setMinPrice(e.target.value)}
                                            className="w-16 bg-transparent text-white text-xs font-semibold focus:outline-none placeholder:text-white/40"
                                        />
                                        <span className="text-white/30">—</span>
                                        <input
                                            type="number"
                                            placeholder="Max"
                                            value={maxPrice}
                                            onChange={(e) => setMaxPrice(e.target.value)}
                                            className="w-16 bg-transparent text-white text-xs font-semibold focus:outline-none placeholder:text-white/40"
                                        />
                                    </div>
                                    <div className="relative flex items-center gap-2 bg-white/10 rounded-xl px-3.5 py-2 border border-white/15">
                                        <span className="text-[11px] text-white/70 font-bold">Sort:</span>
                                        <select
                                            value={sort}
                                            onChange={(e) => setSort(e.target.value)}
                                            className="bg-transparent text-white text-xs font-semibold focus:outline-none appearance-none pr-5 cursor-pointer"
                                        >
                                            {sortOptions.map((o) => (
                                                <option key={o} value={o} className="text-brand-dark">
                                                    {o}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown
                                            size={12}
                                            className="text-white/50 absolute right-2.5 pointer-events-none"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMinPrice('');
                                            setMaxPrice('');
                                            setSort('newest');
                                            setSearchTerm('');
                                            setCategory('All');
                                        }}
                                        className="inline-flex items-center gap-1 text-xs font-bold text-brand-light hover:text-white transition-colors px-2 cursor-pointer"
                                    >
                                        <RotateCcw size={12} />
                                        <span>Reset</span>
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Category Navigation */}
            <div className="flex overflow-x-auto pb-1 gap-2 no-scrollbar">
                {categories.map((cat) => (
                    <button
                        key={cat}
                        type="button"
                        onClick={() => {setCategory(cat);setSegment('all');}}
                        className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all border cursor-pointer ${
                            category === cat
                                ? 'bg-brand-dark text-brand-light border-brand-dark shadow-xs'
                                : 'bg-white text-brand-dark/65 border-brand-dark/10 hover:border-brand-dark/30 hover:text-brand-dark'
                        }`}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            <DataState error={error} retry={() => setRevision(value => value+1)}/>
            {/* Product Grid */}
            {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                    {[...Array(8)].map((_, i) => (
                        <div
                            key={i}
                            className="bg-white rounded-2xl border border-brand-dark/5 h-56 animate-pulse p-3 flex flex-col justify-between"
                        >
                            <div className="h-32 bg-[#F3F6F3] rounded-xl" />
                            <div className="space-y-2">
                                <div className="h-3 bg-[#F3F6F3] rounded w-1/2" />
                                <div className="h-4 bg-[#F3F6F3] rounded w-3/4" />
                            </div>
                        </div>
                    ))}
                </div>
            ) : error ? null : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 pb-16">
                    {visibleProducts.length > 0 ? (
                        visibleProducts.map((product: any) => (
                            <ProductCard key={product.id} product={product} onAddToCart={handleAddToCart} />
                        ))
                    ) : (
                        <div className="col-span-full py-16 text-center bg-white rounded-3xl border border-brand-dark/10">
                            <div className="mx-auto h-14 w-14 bg-[#FAF8F5] rounded-2xl flex items-center justify-center mb-3 border border-brand-dark/10">
                                <Search className="h-6 w-6 text-brand-dark/35" />
                            </div>
                            <h3 className="text-base font-extrabold text-brand-dark">No results found</h3>
                            <p className="text-xs text-brand-dark/55 mt-1">
                                Try adjusting your filters or search query.
                            </p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
