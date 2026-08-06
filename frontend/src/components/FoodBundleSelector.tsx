import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBasket, Users, Check, ArrowRight, Zap, Leaf, Award, Plus, ShoppingCart, X } from 'lucide-react';
import { useCart } from '../context/CartContext';

import { API_URL } from '../config';

const getMockDetails = (itemName: string) => {
    let img = 'https://images.unsplash.com/photo-1595858619620-802c66802f06?w=200&h=200&fit=crop';
    let qty = '1x';
    let price = '₦' + Math.floor(Math.random() * 5000 + 1000).toLocaleString();
    
    const lower = itemName.toLowerCase();
    if (lower.includes('yam')) {
        img = 'https://images.unsplash.com/photo-1596482168580-dfc264a787b2?w=200&h=200&fit=crop';
    } else if (lower.includes('tomato') || lower.includes('veggie')) {
        img = 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=200&h=200&fit=crop';
    } else if (lower.includes('rice')) {
        img = 'https://images.unsplash.com/photo-1536304929831-ee1ca9d44906?w=200&h=200&fit=crop';
    } else if (lower.includes('bean')) {
        img = 'https://images.unsplash.com/photo-1551462147-37885acc36f1?w=200&h=200&fit=crop';
    } else if (lower.includes('oil')) {
        img = 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=200&h=200&fit=crop';
    } else if (lower.includes('egg')) {
        img = 'https://images.unsplash.com/photo-1587486913049-53fc88980cfc?w=200&h=200&fit=crop';
    } else if (lower.includes('onion')) {
        img = 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=200&h=200&fit=crop';
    } else if (lower.includes('chicken')) {
        img = 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?w=200&h=200&fit=crop';
    }

    const match = itemName.match(/^(\d+(?:kg|L|x)?\s*(?:Large|Small|Medium)?)/i);
    if (match) {
        qty = match[1].trim();
    }
    
    return { img, qty, price };
};

export default function FoodBundleSelector({ isPublic = false, isCompact = false }: { isPublic?: boolean, isCompact?: boolean }) {
    const [selectedIdx, setSelectedIdx] = useState(1); // Default to Standard
    const [bundles, setBundles] = useState<any[]>([]);
    const [showModal, setShowModal] = useState<any>(null);
    const { addToCart } = useCart();
    
    useEffect(() => {
        fetch(`${API_URL}/bundles`)
            .then(res => res.json())
            .then(data => {
                if (data && data.length > 0) setBundles(data);
            })
            .catch(err => console.error(err));
    }, []);

    const bundle = bundles[selectedIdx] || bundles[0];
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isCompact || !scrollRef.current) return;
        const interval = setInterval(() => {
            if (scrollRef.current) {
                const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
                if (scrollLeft + clientWidth >= scrollWidth - 10) {
                    scrollRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                } else {
                    scrollRef.current.scrollBy({ left: 260, behavior: 'smooth' });
                }
            }
        }, 3500);
        return () => clearInterval(interval);
    }, [isCompact]);

    const handleAddToCart = (idx?: number) => {
        if (!bundle) return;
        const b = idx !== undefined ? bundles[idx] : bundle;
        const bundleItem = {
            id: `bundle-${b.id}`,
            name: `${b.name} Bundle`,
            price: b.price,
            farmer: { name: 'Farmmerce Direct' },
            imageUrl: b.imageUrl
        };
        addToCart(bundleItem);
        alert(`${b.name} added to your cart!`);
    };

    const renderModal = () => {
        if (!showModal) return null;
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white rounded-[2.5rem] shadow-2xl max-w-2xl w-full overflow-hidden border border-gray-100 flex flex-col max-h-[90vh]"
                >
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                        <div>
                            <h3 className="text-2xl font-black text-brand-dark tracking-tight">{showModal.name} Contents</h3>
                            <p className="text-sm text-gray-500 font-medium">Included items and their market values</p>
                        </div>
                        <button onClick={() => setShowModal(null)} className="p-2 text-gray-400 hover:text-brand-dark transition-colors bg-white rounded-full shadow-sm">
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                    
                    <div className="p-6 overflow-y-auto space-y-4">
                        {showModal.items.map((item: any, idx: number) => {
                            const itemName = typeof item === 'string' ? item : item.name || JSON.stringify(item);
                            const { img, qty, price } = getMockDetails(itemName);
                            return (
                                <div key={idx} className="flex items-center gap-4 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                    <div className="w-16 h-16 rounded-xl overflow-hidden shadow-sm shrink-0 bg-white">
                                        <img src={img} alt={itemName} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold text-brand-dark">{itemName}</h4>
                                        <p className="text-xs text-gray-400 font-medium mt-1">Est. Market Value: <span className="text-brand-dark font-bold">{price}</span></p>
                                    </div>
                                    <div className="px-3 py-1 bg-brand-light/20 text-brand-dark font-black text-xs uppercase tracking-widest rounded-lg border border-brand-light/30 text-center">
                                        {qty}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    
                    <div className="p-6 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
                        <div>
                            <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Bundle Price</p>
                            <p className="text-3xl font-black text-brand-dark">₦{showModal.price.toLocaleString()}</p>
                        </div>
                        <button
                            onClick={() => {
                                handleAddToCart(bundles.findIndex(b => b.id === showModal.id));
                                setShowModal(null);
                            }}
                            className="px-8 py-4 bg-brand-dark text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-brand-mars transition-all shadow-lg flex items-center gap-2 active:scale-95"
                        >
                            <Plus size={16} /> Add to Cart
                        </button>
                    </div>
                </motion.div>
            </div>
        );
    };

    if (isCompact) {
        return (
            <div className="w-full px-4 sm:px-6">
                {renderModal()}
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                        <div className="w-2 h-8 bg-brand-dark rounded-full" />
                        <div>
                            <h2 className="text-2xl font-black text-brand-dark tracking-tight leading-none">
                                Premium <span className="text-brand-mars">Bundles</span>
                            </h2>
                            <p className="text-xs text-gray-400 font-medium mt-1">Curated for your family's health</p>
                        </div>
                    </div>
                </div>
                
                <div 
                    ref={scrollRef}
                    className="flex gap-6 overflow-x-auto no-scrollbar pb-8 -mx-4 px-4 sm:mx-0 sm:px-0 scroll-smooth snap-x snap-mandatory"
                >
                    {bundles.length === 0 && <div className="text-gray-400 text-sm py-4 italic">Preparing fresh bundles...</div>}
                    {bundles.map((b, i) => (
                        <motion.div
                            key={b.id}
                            whileHover={{ y: -8 }}
                            className="snap-center flex-shrink-0 w-[280px] bg-white rounded-[2.5rem] shadow-[0_10px_40px_rgba(0,0,0,0.04)] border border-gray-100/80 overflow-hidden group hover:shadow-[0_20px_50px_rgba(1,63,49,0.1)] hover:border-brand-dark/10 transition-all duration-500 relative"
                        >
                            <div className="h-40 relative overflow-hidden bg-gray-50 cursor-pointer" onClick={() => setShowModal(b)}>
                                <img src={b.imageUrl} alt={b.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000 ease-out" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center">
                                    <span className="text-white font-bold text-xs uppercase tracking-widest bg-white/20 backdrop-blur-md px-4 py-2 rounded-full mt-10">Click to view items</span>
                                </div>
                                <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-xl backdrop-blur-md border border-white/30 bg-brand-dark text-white">
                                    {b.savings} OFF
                                </div>
                            </div>
                            <div className="p-6">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className="px-2 py-0.5 bg-brand-light/20 text-brand-dark/60 rounded-md text-[9px] font-black uppercase tracking-wider border border-brand-light/30">
                                        {b.familySize}
                                    </span>
                                </div>
                                <h3 className="text-lg font-black text-brand-dark leading-tight mb-4 group-hover:text-brand-mars transition-colors">{b.name}</h3>
                                
                                <div className="space-y-2 mb-6 overflow-y-auto max-h-24 pr-2 custom-scrollbar">
                                    {b.items.map((item: any) => {
                                       const itemName = typeof item === 'string' ? item : item.name || JSON.stringify(item);
                                       return (
                                       <div key={itemName} className="flex items-center gap-2 text-[11px] text-gray-500 font-medium cursor-pointer hover:text-brand-dark transition-colors" onClick={() => setShowModal(b)}>
                                          <div className="w-1.5 h-1.5 rounded-full shrink-0 bg-brand-light" />
                                          <span className="truncate">{itemName}</span>
                                       </div>
                                       );
                                    })}
                                </div>
                                
                                <div className="flex items-center justify-between pt-5 border-t border-gray-50">
                                    <div>
                                        <p className="text-[10px] font-bold text-gray-300 line-through leading-none mb-1">₦{(b.price * 1.3).toLocaleString()}</p>
                                        <p className="text-xl font-black text-brand-dark leading-none">₦{b.price.toLocaleString()}</p>
                                    </div>
                                    <button
                                        onClick={() => handleAddToCart(i)}
                                        className="w-11 h-11 bg-brand-dark text-white rounded-2xl shadow-lg hover:bg-brand-mars transition-all transform active:scale-90 flex items-center justify-center group/btn"
                                    >
                                        <Plus size={20} className="group-hover/btn:rotate-90 transition-transform duration-300" />
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className={`space-y-8 ${isPublic ? 'max-w-6xl mx-auto py-12' : ''}`}>
            {renderModal()}
            {/* ── HEADER ── */}
            <div className={`flex flex-col md:flex-row md:items-end justify-between px-4 gap-4`}>
                <div className="max-w-xl">
                    <div className="flex items-center gap-2 mb-2">
                        <Leaf className="text-brand-dark w-5 h-5" />
                        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-brand-dark/40">Direct Harvest Program</span>
                    </div>
                    <h2 className="text-3xl md:text-5xl font-black text-brand-dark tracking-tighter leading-none mb-1">
                        Monthly <span className="bg-gradient-to-r from-brand-mars to-brand-yellow font-black bg-clip-text text-transparent">Family Bundles</span>
                    </h2>
                    <p className="text-sm md:text-base text-gray-400 font-medium">Choose your range and save up to 35% compared to open market prices.</p>
                </div>
                <div className="flex bg-gray-100/80 p-2 rounded-[2rem] gap-1 shadow-inner overflow-x-auto no-scrollbar">
                    {bundles.length === 0 && <span className="p-3 text-sm text-gray-400">Loading...</span>}
                    {bundles.map((b, i) => (
                        <button
                            key={b.id}
                            onClick={() => setSelectedIdx(i)}
                            className={`flex-shrink-0 px-6 py-3 rounded-[1.75rem] text-[11px] font-black uppercase tracking-widest transition-all duration-300 relative ${
                                selectedIdx === i ? 'text-white' : 'text-gray-400 hover:text-gray-600'
                            }`}
                        >
                            {selectedIdx === i && (
                                <motion.div
                                    layoutId="active-pill"
                                    className={`absolute inset-0 rounded-[1.75rem] shadow-xl bg-gradient-to-r ${b.color}`}
                                />
                            )}
                            <span className="relative z-10 whitespace-nowrap">{b.familySize}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* ── MAIN BUNDLE SHOWCASE ── */}
            {bundle && (
            <AnimatePresence mode="wait">
                <motion.div
                    key={bundle.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    className="grid grid-cols-1 lg:grid-cols-2 gap-0 overflow-hidden bg-white rounded-[3rem] shadow-2xl border border-gray-100 mx-4"
                >
                    {/* Visual Section */}
                    <div className="relative h-64 lg:h-auto overflow-hidden bg-brand-light cursor-pointer group" onClick={() => setShowModal(bundle)}>
                        <motion.img
                            key={bundle.imageUrl}
                            src={bundle.imageUrl}
                            alt={bundle.name}
                            initial={{ scale: 1.1, opacity: 0.5 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.8 }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-8 transition-colors group-hover:from-black/90 group-hover:via-black/50">
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <span className="text-white font-bold text-sm uppercase tracking-widest bg-white/20 backdrop-blur-md px-6 py-3 rounded-full mt-10">Click to view items</span>
                            </div>
                            <div className="relative z-10">
                                <div className="flex items-center gap-3 mb-2">
                                    <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${bundle.badge}`}>
                                        {bundle.savings} Applied
                                    </div>
                                    {bundle.featured && (
                                        <div className="flex items-center gap-1 bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-full text-[10px] font-black text-white uppercase tracking-widest border border-white/20">
                                            <Award size={12} /> Popular
                                        </div>
                                    )}
                                </div>
                                <h3 className="text-4xl lg:text-6xl font-black text-white tracking-tighter drop-shadow-lg">{bundle.name}</h3>
                            </div>
                        </div>
                    </div>

                    {/* Details Section */}
                    <div className="p-8 lg:p-12 flex flex-col justify-between">
                        <div>
                            <div className="flex items-center gap-3 mb-8">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-xl bg-gradient-to-br ${bundle.color}`}>
                                    <ShoppingBasket size={24} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Monthly Provisions</p>
                                    <p className="text-xl font-bold text-brand-dark">Direct from 8+ Farms</p>
                                </div>
                            </div>

                            <div className="space-y-3 mb-10 cursor-pointer" onClick={() => setShowModal(bundle)}>
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-300 pl-1 hover:text-brand-dark transition-colors">Included in this bundle (Click to view images)</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto max-h-48 pr-2 custom-scrollbar">
                                    {bundle.items.map((item: any, idx: number) => {
                                        const itemName = typeof item === 'string' ? item : item.name || JSON.stringify(item);
                                        return (
                                        <motion.div
                                            key={itemName}
                                            initial={{ opacity: 0, x: -10 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: 0.1 + idx * 0.05 }}
                                            className="flex items-center gap-3 bg-gray-50 p-3.5 rounded-2xl border border-gray-100/50 hover:bg-white hover:border-brand-dark/20 transition-all"
                                        >
                                            <div className="w-6 h-6 bg-white rounded-lg flex items-center justify-center shadow-sm shrink-0">
                                                <Check size={14} style={{ color: bundle.accentColor || 'currentColor' }} />
                                            </div>
                                            <span className="text-sm font-bold text-gray-700">{itemName}</span>
                                        </motion.div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <div className="flex items-center justify-between px-2 pt-6 border-t border-gray-100">
                                <div>
                                    <p className="text-[12px] font-black uppercase tracking-widest text-brand-mars mb-1">Exclusive Monthly Offer</p>
                                    <div className="flex items-baseline gap-4">
                                        <span className="text-5xl lg:text-7xl font-black text-brand-dark leading-none tracking-tighter">₦{bundle.price.toLocaleString()}</span>
                                        <span className="text-lg text-gray-300 font-black line-through">₦{(bundle.price * 1.3).toLocaleString()}</span>
                                    </div>
                                </div>
                                <div className="hidden sm:block text-right">
                                    <div className="flex justify-end -space-x-3 mb-2">
                                        {[1, 2, 3, 4].map(i => (
                                            <div key={i} className="w-8 h-8 rounded-full border-4 border-white bg-gray-200 overflow-hidden shadow-sm">
                                                <div className="w-full h-full bg-cover flex items-center justify-center text-xs font-black">🚜</div>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Verified Local Farms</p>
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3">
                                <button
                                    onClick={() => handleAddToCart()}
                                    className={`flex-1 py-5 bg-brand-dark text-white rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-black transition-all shadow-2xl active:scale-95`}
                                >
                                    <Zap size={16} className="text-brand-light" />
                                    Add Bundle to Cart
                                </button>
                                <button onClick={() => setShowModal(bundle)} className="px-8 py-5 border-2 border-gray-100 text-brand-dark rounded-2xl font-black uppercase tracking-widest text-xs hover:border-brand-dark hover:bg-gray-50 transition-all flex items-center justify-center gap-2">
                                    <ArrowRight size={16} /> Details
                                </button>
                            </div>

                            <div className="flex items-center justify-center gap-6 text-[10px] font-black uppercase tracking-widest text-gray-400 mt-2">
                                <span className="flex items-center gap-2"><Leaf size={14} className="text-brand-dark" /> 100% Organic</span>
                                <span className="w-1.5 h-1.5 bg-gray-200 rounded-full" />
                                <span className="flex items-center gap-2"><Check size={14} style={{ color: bundle.accentColor }} /> Free Logistics</span>
                            </div>
                        </div>
                    </div>
                </motion.div>
            </AnimatePresence>
            )}
        </div>
    );
}
