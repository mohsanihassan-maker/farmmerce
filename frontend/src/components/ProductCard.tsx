import { Plus, Check, QrCode, Star, Image as ImageIcon, X, Sprout, Calendar, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import ReviewModal from './ReviewModal';

interface ProductCardProps { product: any; onAddToCart: (id: number) => void; }

export default function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const [reviewOpen, setReviewOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const stockCount = Number(product.stock) || 0;
  const available = stockCount > 0;
  const seller = product.farmer?.name || 'Farmmerce Direct';
  const showPhoto = product.imageUrl && failedImage !== product.imageUrl;
  const add = () => {
    if (!available) return;
    onAddToCart(product.id);
    setJustAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setJustAdded(false), 1200);
  };
  return <>
    <motion.article className="market-card" whileHover={{ y: -3 }} transition={{ duration: .2 }}>
      <div
        className="market-card-photo"
        role="button"
        tabIndex={0}
        aria-label={`View details for ${product.name}`}
        onClick={() => setDetailOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDetailOpen(true); } }}
      >
        {showPhoto ? <img src={product.imageUrl} alt={product.name} loading="lazy" onError={() => setFailedImage(product.imageUrl)} /> : <div className="market-photo-placeholder"><ImageIcon size={28} strokeWidth={1} /><span>Product photo coming soon</span></div>}
        {product.categoryName && <span className="market-category-label">{product.categoryName}</span>}
        {product.traceabilityId && <Link to={`/trace/${product.traceabilityId}`} onClick={(e) => e.stopPropagation()} className="market-trace" aria-label={`Trace origin for ${product.name}`} title="View source record"><QrCode size={13} /><span>Trace</span></Link>}
        {!available ? (
          <span className="market-stock-label">Out of stock</span>
        ) : stockCount <= 10 ? (
          <span className="market-stock-label">{stockCount} left in stock</span>
        ) : null}
      </div>
      <div className="market-card-body">
        {product.farmer?.id ? <Link className="market-seller" to={`/farmer/${product.farmer.id}`}>{seller}</Link> : <span className="market-seller">{seller}</span>}
        <h3>
          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            className="text-left hover:underline focus:underline cursor-pointer w-full"
          >
            {product.name}
          </button>
        </h3>
        <button type="button" className="market-rating" onClick={() => setReviewOpen(true)} aria-label={`Read or write reviews for ${product.name}`}><Star size={12} fill={Number(product.avgRating) > 0 ? 'currentColor' : 'none'} /><span>{Number(product.avgRating) > 0 ? `${Number(product.avgRating).toFixed(1)} · ${product.reviewCount ?? 0} reviews` : 'Reviews'}</span></button>
        <div className="market-card-bottom"><div><strong>₦{Number(product.price).toLocaleString('en-NG')}</strong>{product.unit && <span> / {product.unit}</span>}</div><button type="button" onClick={add} disabled={!available} className="market-add" aria-label={available ? `Add ${product.name} to basket` : `${product.name} is out of stock`}>{justAdded ? <Check size={16} /> : <Plus size={16} />}<span>{justAdded ? 'Added' : 'Add'}</span></button></div>
      </div>
    </motion.article>

    <AnimatePresence>
      {detailOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${product.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-dark/70 backdrop-blur-sm p-4"
          onClick={() => setDetailOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden border border-brand-dark/10"
          >
            <div className="relative h-56 bg-[#edf0e5]">
              {showPhoto ? (
                <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="market-photo-placeholder"><ImageIcon size={36} strokeWidth={1} /><span>Product photo coming soon</span></div>
              )}
              <button
                type="button"
                aria-label="Close product details"
                onClick={() => setDetailOpen(false)}
                className="absolute top-4 right-4 p-2 bg-white/90 hover:bg-white text-brand-dark rounded-full shadow-md cursor-pointer"
              >
                <X size={18} />
              </button>
              {product.categoryName && (
                <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 text-brand-dark text-[10px] font-extrabold uppercase tracking-wider">
                  {product.categoryName}
                </span>
              )}
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-brand-green flex items-center gap-1.5 mb-1">
                    <Sprout size={13} />
                    {product.farmer?.id ? (
                      <Link to={`/farmer/${product.farmer.id}`} className="hover:underline" onClick={() => setDetailOpen(false)}>
                        {seller}
                      </Link>
                    ) : (
                      <span>{seller}</span>
                    )}
                  </p>
                  <h2 className="text-2xl font-extrabold text-brand-dark tracking-tight">{product.name}</h2>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-2xl font-extrabold text-brand-dark">₦{Number(product.price).toLocaleString('en-NG')}</p>
                  {product.unit && <p className="text-xs text-brand-dark/55 font-semibold">per {product.unit}</p>}
                </div>
              </div>

              <p className="text-sm text-brand-dark/75 leading-relaxed">
                {product.description || 'Freshly sourced through the Farmmerce marketplace.'}
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 rounded-xl bg-[#FAF8F5] border border-brand-dark/10 text-xs">
                  <span className="text-brand-dark/50 font-bold uppercase tracking-wider block text-[10px]">Availability</span>
                  <span className="font-extrabold text-brand-dark flex items-center gap-1.5 mt-0.5">
                    <Package size={13} className="text-brand-green" />
                    {available ? `${stockCount} ${product.unit || 'units'} available` : 'Out of stock'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF8F5] border border-brand-dark/10 text-xs">
                  <span className="text-brand-dark/50 font-bold uppercase tracking-wider block text-[10px]">Earliest Dispatch</span>
                  <span className="font-extrabold text-brand-dark flex items-center gap-1.5 mt-0.5">
                    <Calendar size={13} className="text-brand-green" />
                    {product.availableFrom ? new Date(product.availableFrom).toLocaleDateString() : 'Ready for next dispatch'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-brand-dark/10">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => { setDetailOpen(false); setReviewOpen(true); }}
                    className="px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-brand-dark/15 text-xs font-extrabold text-brand-dark hover:bg-brand-light/40 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Star size={13} className="text-amber-500 fill-amber-500" />
                    <span>Reviews ({product.reviewCount ?? 0})</span>
                  </button>
                  {product.traceabilityId && (
                    <Link
                      to={`/trace/${product.traceabilityId}`}
                      onClick={() => setDetailOpen(false)}
                      className="px-3.5 py-2.5 rounded-xl bg-[#FAF8F5] border border-brand-dark/15 text-xs font-extrabold text-brand-dark hover:bg-brand-light/40 transition-colors flex items-center gap-1.5"
                    >
                      <QrCode size={13} />
                      <span>Source Record</span>
                    </Link>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!available}
                  onClick={add}
                  className="px-6 py-3 rounded-xl bg-brand-dark text-brand-light font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white disabled:opacity-40 transition-all flex items-center gap-2 cursor-pointer"
                >
                  {justAdded ? <Check size={15} /> : <Plus size={15} />}
                  <span>{justAdded ? 'Added to Basket' : 'Add to Basket'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    <ReviewModal isOpen={reviewOpen} onClose={() => setReviewOpen(false)} productId={product.id} productName={product.name} />
  </>;
}
