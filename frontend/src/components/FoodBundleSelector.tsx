import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBasket, Check, ArrowRight, Plus, X, Eye } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { API_URL } from '../config';
import SeedMark from './SeedMark';

const getIngredientDetails = (item: any) => {
    const itemName = typeof item === 'string' ? item : item?.name || 'Bundle ingredient';
    const match = itemName.match(/^(\d+(?:\.\d+)?\s*(?:kg|L|x|Large|Small|Medium|Crates?|Baskets?|Tubers?|Whole|Paint\s+Buckets?|Cups?|Bags?|Packs?)?)/i);
    return {
        itemName,
        img: typeof item === 'object' ? item?.imageUrl : null,
        qty: typeof item === 'object' && item.quantity ? `${item.quantity}x` : match?.[1]?.trim() || 'Included'
    };
};

export default function FoodBundleSelector({
    isPublic = false,
    isCompact = false,
}: {
    isPublic?: boolean;
    isCompact?: boolean;
}) {
    const [selectedIdx, setSelectedIdx] = useState(1); // Default to Standard
    const [bundles, setBundles] = useState<any[]>([]);
    const [loadingBundles, setLoadingBundles] = useState(true);
    const [bundleError, setBundleError] = useState(false);
    const [addedBundleId, setAddedBundleId] = useState<number | null>(null);
    const [showModal, setShowModal] = useState<any>(null);
    const { addToCart } = useCart();
    const modalRef = useRef<HTMLDivElement>(null);
    const modalOpen = Boolean(showModal);
    useEffect(() => {
        if (!modalOpen) return;
        const previousFocus = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const frame = requestAnimationFrame(() => modalRef.current?.querySelector<HTMLButtonElement>('button')?.focus());
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setShowModal(null);
            if (event.key !== 'Tab') return;
            const controls = modalRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input, [tabindex="0"]');
            if (!controls?.length) return;
            const first = controls[0], last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        };
        document.addEventListener('keydown', onKey);
        return () => { cancelAnimationFrame(frame); document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', onKey); previousFocus?.focus(); };
    }, [modalOpen]);

    const loadBundles = () => {
        setLoadingBundles(true);
        setBundleError(false);
        fetch(`${API_URL}/bundles`)
            .then((res) => {
                if (!res.ok) throw new Error('Bundles unavailable');
                return res.json();
            })
            .then((data) => {
                if (Array.isArray(data)) setBundles(data);
                setLoadingBundles(false);
            })
            .catch(() => {
                setBundleError(true);
                setLoadingBundles(false);
            });
    };

    useEffect(() => {
        loadBundles();
    }, []);

    const bundle = bundles[selectedIdx] || bundles[0];
    const scrollRef = useRef<HTMLDivElement>(null);

    const handleAddToCart = (idx?: number) => {
        if (!bundle && idx === undefined) return;
        const b = idx !== undefined ? bundles[idx] : bundle;
        if (!b) return;
        const numericId = Number(b.productId ?? b.id);
        const bundleItem = {
            id: numericId,
            productId: numericId,
            name: `${b.name} Bundle`,
            price: Number(b.price),
            unit: 'bundle',
            farmer: { name: 'Farmmerce Direct' },
            imageUrl: b.imageUrl,
        };
        addToCart(bundleItem);
        setAddedBundleId(b.id);
        setTimeout(() => setAddedBundleId((curr) => (curr === b.id ? null : curr)), 1600);
    };

    const renderModal = () => {
        if (!showModal) return null;
        return (
            <AnimatePresence>
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="bundle-modal-title"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#173f32]/65 backdrop-blur-xs p-4"
                    onClick={() => setShowModal(null)}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.97, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.97, y: 10 }}
                        onClick={(e) => e.stopPropagation()}
                        ref={modalRef}
                        className="bundle-detail-modal bg-[#fffef9] rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden border border-[#d0dac3] flex flex-col max-h-[88vh]"
                    >
                        {/* Modal Header */}
                        <div className="p-6 border-b border-[#d8dfd0] flex justify-between items-start gap-4 bg-[#f5f3ec]">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#eaf0e0] border border-[#cdd8c1] shrink-0">
                                    <img
                                        src={showModal.imageUrl}
                                        alt={showModal.name}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div>
                                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#51634a]">
                                            <SeedMark className="w-3 h-3 text-[#2a7a4c]" />
                                            Household tier · {showModal.familySize}
                                        </span>
                                        {showModal.featured && (
                                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#ceee73] text-[#173f32]">
                                                Household Favourite
                                            </span>
                                        )}
                                    </div>
                                    <h3
                                        id="bundle-modal-title"
                                        className="text-2xl text-[#173f32] tracking-tight"
                                    >
                                        {showModal.name} <em>Contents</em>
                                    </h3>
                                    <p className="text-xs text-[#5d6b5e] mt-0.5">
                                        {showModal.items?.length || 0} curated harvest staples included in this household box
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                aria-label="Close bundle contents modal"
                                onClick={() => setShowModal(null)}
                                className="p-2 text-[#5d6b5e] hover:text-[#173f32] transition-colors bg-[#fffef9] rounded-md border border-[#cdd8c1] cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Bundle Switcher inside Modal so users can compare Lite / Standard / Pro / Feast */}
                        {bundles.length > 1 && (
                            <div className="px-6 py-3 bg-[#eaf0e0]/65 border-b border-[#d8dfd0] flex items-center gap-2 overflow-x-auto no-scrollbar">
                                <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#51634a] shrink-0 mr-1">
                                    Compare tier:
                                </span>
                                {bundles.map((b) => (
                                    <button
                                        key={b.id}
                                        type="button"
                                        onClick={() => setShowModal(b)}
                                        className={`px-3 py-1.5 rounded text-xs font-semibold transition-all shrink-0 cursor-pointer border ${
                                            showModal.id === b.id
                                                ? 'bg-[#173f32] text-[#fffef9] border-[#173f32]'
                                                : 'bg-[#fffef9] text-[#173f32] border-[#cdd8c1] hover:border-[#799261]'
                                        }`}
                                    >
                                        {b.name} · {b.familySize}
                                    </button>
                                ))}
                            </div>
                        )}

                        {/* Items List */}
                        <div className="p-6 overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#fffef9]">
                            {showModal.items?.map((item: any, idx: number) => {
                                const { itemName, img, qty } = getIngredientDetails(item);
                                return (
                                    <div
                                        key={idx}
                                        className="flex items-center justify-between gap-3 bg-[#f5f3ec] p-3.5 rounded-md border border-[#d8dfd0] hover:border-[#879e72] transition-colors"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-10 h-10 rounded overflow-hidden shrink-0 bg-[#fffef9] border border-[#d8dfd0] flex items-center justify-center">
                                                {img ? (
                                                    <img src={img} alt={itemName} className="w-full h-full object-cover" />
                                                ) : (
                                                    <span className="text-[11px] font-bold text-[#51634a]">
                                                        {String(idx + 1).padStart(2, '0')}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <h4 className="text-xs font-semibold text-[#173f32] leading-snug">{itemName}</h4>
                                                <p className="text-[11px] text-[#5d6b5e]">Direct harvest staple</p>
                                            </div>
                                        </div>
                                        <span className="px-2.5 py-1 bg-[#eaf0e0] text-[#173f32] font-bold text-[10px] uppercase tracking-wider rounded border border-[#cdd8c1] shrink-0">
                                            {qty}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Modal Footer */}
                        <div className="p-6 border-t border-[#d8dfd0] bg-[#f5f3ec] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <p className="text-[10px] text-[#51634a] font-bold uppercase tracking-[0.14em] mb-0.5">
                                    Complete Bundle Price
                                </p>
                                <div className="flex items-baseline gap-2.5">
                                    <p className="text-3xl font-medium text-[#173f32]" style={{ fontFamily: 'var(--font-display)' }}>
                                        ₦{Number(showModal.price).toLocaleString('en-NG')}
                                    </p>
                                    {showModal.savings && (
                                        <span className="text-xs font-semibold text-[#2a7a4c]">
                                            {showModal.savings} vs. open market
                                        </span>
                                    )}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    handleAddToCart(bundles.findIndex((b) => b.id === showModal.id));
                                    setShowModal(null);
                                }}
                                className="px-6 py-3.5 bg-[#173f32] text-[#fffef9] rounded-md font-semibold text-xs hover:bg-[#2a7a4c] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <Plus size={15} />
                                <span>Add {showModal.name} to basket</span>
                            </button>
                        </div>
                    </motion.div>
                </div>
            </AnimatePresence>
        );
    };

    if (isCompact) {
        return <div className="brand-bundles">
            {renderModal()}
            <div className="brand-section-heading"><div><p className="brand-kicker">The household harvest</p><h2>A little planning.<br /><em>A fuller basket.</em></h2></div><p>Four family food bundles, from everyday essentials to a bigger household shop. Explore the contents and find your fit.</p></div>
            {bundles.length > 0 && <div className="bundle-tier-nav" aria-label="Explore bundle sizes">{bundles.map(b => <button key={b.id} onClick={() => setShowModal(b)}><span>Inspect {b.name}</span><span>{b.familySize}</span></button>)}</div>}
            {bundleError ? (
                <div className="ws-panel" role="status">
                    <p className="ws-kicker">Bundles unavailable</p>
                    <h3>We could not load household bundles right now.</h3>
                    <p>Please check your connection or retry in a moment.</p>
                    <button type="button" className="ws-button" onClick={loadBundles}>Try again</button>
                </div>
            ) : (
                <div ref={scrollRef} className="brand-bundle-grid">
                    {loadingBundles ? Array.from({length:4},(_,i)=><div key={i} className="brand-bundle-skeleton animate-pulse" />) : bundles.map((b,i)=><motion.article key={b.id} className={`brand-bundle-card ${b.featured?'is-featured':''}`} whileHover={{y:-4}} transition={{duration:.2}}>
                        <button className="bundle-photo-button" onClick={()=>setShowModal(b)} aria-label={`View contents of ${b.name}`}><img src={b.imageUrl} alt={b.name} loading="lazy"/><span className="bundle-household">{b.familySize}</span>{b.featured&&<span className="bundle-featured-label">A household favourite</span>}</button>
                        <div className="bundle-body"><p className="brand-kicker">Harvest collection · 0{i+1}</p><h3>{b.name}</h3><p className="bundle-staple-count">{b.items?.length || 0} household staples</p><ul>{b.items?.map((item:any,idx:number)=><li key={idx}>{typeof item==='string'?item:item.name||'Bundle ingredient'}</li>)}</ul><button className="bundle-breakdown" onClick={()=>setShowModal(b)}>Explore every ingredient <ArrowRight size={15}/></button></div>
                        <div className="bundle-card-bottom"><div><span>Bundle price</span><strong>₦{Number(b.price).toLocaleString('en-NG')}</strong></div><button onClick={()=>handleAddToCart(i)} aria-label={`Add ${b.name} to basket`}>{addedBundleId===b.id ? <><Check size={16}/><span>Added</span></> : <><Plus size={16}/><span>Add</span></>}</button></div>
                    </motion.article>)}
                </div>
            )}
        </div>;
    }

    return (
        <div className={`brand-bundles space-y-8 ${isPublic ? 'max-w-6xl mx-auto py-8' : ''}`}>
            {renderModal()}

            {/* ── EDITORIAL HEADER & TIER SELECTOR ── */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#d8dfd0]">
                <div className="max-w-xl">
                    <p className="brand-kicker inline-flex items-center gap-2 mb-2">
                        <SeedMark className="w-3.5 h-3.5 text-[#2a7a4c]" />
                        <span>The household harvest</span>
                    </p>
                    <h2
                        className="text-3xl sm:text-4xl text-[#173f32] tracking-tight leading-tight mb-2"
                        style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                    >
                        Monthly family <em className="font-serif italic font-normal text-[#2a7a4c]">food bundles.</em>
                    </h2>
                    <p className="text-xs sm:text-sm text-[#5d6b5e] leading-relaxed">
                        Four curated Nigerian household provisions — from a starter kitchen box to a full extended-family pantry. Select a tier below to inspect every staple or add the complete box to your basket.
                    </p>
                </div>

                {/* Tier Selection Tabs */}
                <div className="flex bg-[#fffef9] p-1.5 rounded-lg gap-1.5 border border-[#cdd8c1] overflow-x-auto no-scrollbar">
                    {bundles.length === 0 && <span className="p-3 text-xs text-[#5d6b5e]">Loading bundles…</span>}
                    {bundles.map((b, i) => (
                        <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelectedIdx(i)}
                            className={`flex-shrink-0 px-4 py-2.5 rounded-md text-left transition-all cursor-pointer ${
                                selectedIdx === i
                                    ? 'bg-[#173f32] text-[#fffef9]'
                                    : 'text-[#173f32] hover:bg-[#eaf0e0]'
                            }`}
                        >
                            <span className="block text-xs font-semibold whitespace-nowrap">{b.name}</span>
                            <span
                                className={`block text-[10px] ${
                                    selectedIdx === i ? 'text-[#ceee73]' : 'text-[#5d6b5e]'
                                }`}
                            >
                                {b.familySize}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* ── ACTIVE TIER FEATURE SHOWCASE ── */}
            {bundle && (
                <AnimatePresence mode="wait">
                    <motion.div
                        key={bundle.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.25 }}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-hidden bg-[#fffef9] rounded-lg border border-[#cdd8c1]"
                    >
                        {/* Visual Section */}
                        <div
                            className="lg:col-span-5 relative min-h-[280px] lg:min-h-full overflow-hidden bg-[#eaf0e0] cursor-pointer group border-b lg:border-b-0 lg:border-r border-[#cdd8c1]"
                            onClick={() => setShowModal(bundle)}
                        >
                            <img
                                src={bundle.imageUrl}
                                alt={bundle.name}
                                className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#173f32]/90 via-[#173f32]/25 to-transparent flex flex-col justify-between p-6">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-[#fffef9] text-[#173f32]">
                                        {bundle.familySize}
                                    </span>
                                    {bundle.featured && (
                                        <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-[#ceee73] text-[#173f32]">
                                            A household favourite
                                        </span>
                                    )}
                                </div>

                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ceee73] mb-1">
                                        Harvest collection · 0{selectedIdx + 1}
                                    </p>
                                    <h3
                                        className="text-3xl text-[#fffef9] tracking-tight mb-3"
                                        style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                                    >
                                        {bundle.name}
                                    </h3>
                                    <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-[#fffef9]/95 text-[#173f32] text-xs font-semibold">
                                        <Eye size={14} />
                                        <span>Inspect full staple breakdown</span>
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Details Section */}
                        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                            <div>
                                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-5 border-b border-[#e4eadb]">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-md flex items-center justify-center bg-[#eaf0e0] text-[#173f32] border border-[#cdd8c1]">
                                            <ShoppingBasket size={18} />
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#51634a]">
                                                Curated Monthly Provisions
                                            </p>
                                            <p className="text-base font-semibold text-[#173f32]">
                                                {bundle.items?.length || 0} Core Kitchen Staples Included
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(bundle)}
                                        className="text-xs font-semibold text-[#173f32] border-b border-[#879e72] pb-0.5 hover:text-[#2a7a4c] flex items-center gap-1.5 cursor-pointer"
                                    >
                                        <span>Open contents breakdown</span>
                                        <ArrowRight size={13} />
                                    </button>
                                </div>

                                <div className="space-y-3 mb-6">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#51634a]">
                                        Staples packed in {bundle.name}:
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        {bundle.items?.map((item: any, idx: number) => {
                                            const { itemName, qty } = getIngredientDetails(item);
                                            return (
                                                <div
                                                    key={`${itemName}-${idx}`}
                                                    className="flex items-center justify-between gap-2 bg-[#f5f3ec] px-3.5 py-2.5 rounded border border-[#d8dfd0]"
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <span className="text-[10px] font-bold text-[#51634a] shrink-0">
                                                            {String(idx + 1).padStart(2, '0')}
                                                        </span>
                                                        <span className="text-xs font-semibold text-[#173f32] truncate">
                                                            {itemName}
                                                        </span>
                                                    </div>
                                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#eaf0e0] text-[#173f32] shrink-0">
                                                        {qty}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            <div className="pt-5 border-t border-[#e4eadb] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#51634a] mb-1">
                                        Bundle Price · {bundle.familySize}
                                    </p>
                                    <div className="flex items-baseline gap-3">
                                        <span
                                            className="text-3xl sm:text-4xl text-[#173f32] leading-none"
                                            style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                                        >
                                            ₦{Number(bundle.price).toLocaleString('en-NG')}
                                        </span>
                                        {bundle.savings && (
                                            <span className="text-xs font-semibold text-[#2a7a4c]">
                                                {bundle.savings}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setShowModal(bundle)}
                                        className="px-4 py-3 bg-[#f5f3ec] border border-[#cdd8c1] text-[#173f32] rounded text-xs font-semibold hover:bg-[#eaf0e0] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                        <span>Inspect items</span>
                                        <ArrowRight size={14} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleAddToCart()}
                                        className="px-6 py-3 bg-[#173f32] text-[#fffef9] rounded text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#2a7a4c] transition-colors cursor-pointer"
                                    >
                                        {addedBundleId === bundle.id ? <Check size={15} /> : <Plus size={15} />}
                                        <span>
                                            {addedBundleId === bundle.id
                                                ? `${bundle.name} added to basket`
                                                : `Add ${bundle.name} to basket`}
                                        </span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </AnimatePresence>
            )}

            {/* ── ALL 4 BUNDLES SIDE-BY-SIDE COMPARISON GRID ── */}
            {bundles.length > 0 && (
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#51634a]">
                            Compare all 4 household bundle tiers
                        </p>
                        <p className="text-xs text-[#5d6b5e]">Click any card to switch tier or open its contents modal</p>
                    </div>
                    <div className="brand-bundle-grid">
                        {bundles.map((b, i) => (
                            <motion.article
                                key={b.id}
                                className={`brand-bundle-card ${b.featured ? 'is-featured' : ''} ${
                                    selectedIdx === i ? 'ring-2 ring-[#173f32]' : ''
                                }`}
                                whileHover={{ y: -3 }}
                                transition={{ duration: 0.2 }}
                            >
                                <button
                                    className="bundle-photo-button"
                                    onClick={() => {
                                        setSelectedIdx(i);
                                        setShowModal(b);
                                    }}
                                    aria-label={`View contents of ${b.name}`}
                                >
                                    <img src={b.imageUrl} alt={b.name} loading="lazy" />
                                    <span className="bundle-household">{b.familySize}</span>
                                    {b.featured && <span className="bundle-featured-label">A household favourite</span>}
                                </button>
                                <div className="bundle-body">
                                    <p className="brand-kicker">Harvest collection · 0{i + 1}</p>
                                    <h3>{b.name}</h3>
                                    <p className="bundle-staple-count">{b.items?.length || 0} household staples</p>
                                    <ul>
                                        {b.items?.map((item: any, idx: number) => (
                                            <li key={idx}>{typeof item === 'string' ? item : item.name || 'Bundle ingredient'}</li>
                                        ))}
                                    </ul>
                                    <button className="bundle-breakdown" onClick={() => setShowModal(b)}>
                                        Explore every ingredient <ArrowRight size={15} />
                                    </button>
                                </div>
                                <div className="bundle-card-bottom">
                                    <div>
                                        <span>Bundle price</span>
                                        <strong>₦{Number(b.price).toLocaleString('en-NG')}</strong>
                                    </div>
                                    <button onClick={() => handleAddToCart(i)} aria-label={`Add ${b.name} to basket`}>
                                        {addedBundleId === b.id ? (
                                            <>
                                                <Check size={16} />
                                                <span>Added</span>
                                            </>
                                        ) : (
                                            <>
                                                <Plus size={16} />
                                                <span>Add</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </motion.article>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
