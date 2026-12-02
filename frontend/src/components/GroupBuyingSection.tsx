import ProductImage from './ProductImage';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Timer, CheckCircle2, X, ShoppingBag, ChevronUp, ChevronDown, Share2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config';
import { api } from '../api';

/**
 * GroupBuyingSection — Seasonal floating panel.
 * Visibility is controlled from the backend (/api/group-deals/panel-enabled).
 * Admins toggle it on/off from the Dashboard > Group Deals tab.
 */
export default function GroupBuyingSection() {
    const [panelEnabled, setPanelEnabled] = useState(false);
    const [deals, setDeals] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isOpen, setIsOpen] = useState(false);
    const [dismissed, setDismissed] = useState(false);

    useEffect(() => {
        fetch(`${API_URL}/group-deals/panel-enabled`)
            .then((res) => res.json())
            .then((data) => {
                setPanelEnabled(data.enabled);
                if (data.enabled) {
                    fetch(`${API_URL}/group-deals`)
                        .then((res) => res.json())
                        .then((d) => setDeals(d));
                }
            })
            .catch((err) => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    if (loading || !panelEnabled || deals.length === 0 || dismissed) return null;

    return (
        <AnimatePresence>
            <motion.aside
                aria-label="Live Group Buying Deals"
                initial={{ opacity: 0, x: 80 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 80 }}
                transition={{ type: 'spring', damping: 24, stiffness: 200, delay: 0.8 }}
                className="brand-group-panel fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 w-[calc(100vw-2rem)] sm:w-[360px] max-h-[80vh] flex flex-col"
            >
                {/* Panel Header */}
                <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isOpen}
                    onClick={() => setIsOpen((prev) => !prev)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setIsOpen((prev) => !prev);
                        }
                    }}
                    className={`flex items-center justify-between bg-brand-dark border border-brand-light/30 px-5 py-4 cursor-pointer select-none shadow-2xl transition-all ${
                        isOpen ? 'rounded-t-2xl border-b-0' : 'rounded-2xl'
                    }`}
                >
                    <div className="flex items-center gap-3">
                        <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-light opacity-75" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-light" />
                        </span>
                        <div>
                            <p className="text-[10px] font-extrabold text-brand-light uppercase tracking-wider">
                                Shared Purchase
                            </p>
                            <p className="text-white font-extrabold text-sm leading-tight">
                                Group Buy Deals
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 bg-brand-light/15 border border-brand-light/30 text-brand-light text-[10px] font-extrabold rounded-full uppercase">
                            {deals.length} offer{deals.length === 1 ? '' : 's'}
                        </span>
                        <button
                            type="button"
                            aria-label="Dismiss group deals panel"
                            onClick={(e) => {
                                e.stopPropagation();
                                setDismissed(true);
                            }}
                            className="p-1 text-white/50 hover:text-white rounded-lg transition-colors"
                        >
                            <X size={15} />
                        </button>
                        {isOpen ? (
                            <ChevronDown className="w-4 h-4 text-white/70" />
                        ) : (
                            <ChevronUp className="w-4 h-4 text-white/70" />
                        )}
                    </div>
                </div>

                {/* Expandable Body */}
                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            key="panel-body"
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.25, ease: 'easeInOut' }}
                            className="bg-brand-dark border border-brand-light/30 border-t border-t-white/10 rounded-b-2xl overflow-y-auto custom-scrollbar shadow-2xl"
                            style={{ maxHeight: '60vh' }}
                        >
                            <div className="p-4 space-y-3">
                                {deals.map((deal, idx) => (
                                    <FloatingDealCard key={deal.id} deal={deal} index={idx} />
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.aside>
        </AnimatePresence>
    );
}

function useCountdown(expiresAt: string) {
    const [timeLeft, setTimeLeft] = useState<{ h: number; m: number; s: number } | null>(null);

    useEffect(() => {
        const calculate = () => {
            const diff = new Date(expiresAt).getTime() - new Date().getTime();
            if (diff <= 0) return null;
            return {
                h: Math.floor(diff / (1000 * 60 * 60)),
                m: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
                s: Math.floor((diff % (1000 * 60)) / 1000),
            };
        };

        setTimeLeft(calculate());
        const timer = setInterval(() => {
            const next = calculate();
            setTimeLeft(next);
            if (!next) clearInterval(timer);
        }, 1000);

        return () => clearInterval(timer);
    }, [expiresAt]);

    return timeLeft;
}

function FloatingDealCard({ deal, index }: { deal: any; index: number }) {
    const activeGroup = deal.groups?.[0];
    const memberCount = activeGroup?.members?.length || 0;
    const progress = Math.min((memberCount / deal.minParticipants) * 100, 100);
    const isSuccess = activeGroup?.status === 'SUCCESS';
    const countdown = useCountdown(
        activeGroup?.expiresAt || new Date(Date.now() + deal.durationHours * 3600000).toISOString()
    );

    const [loadingAction, setLoadingAction] = useState(false);
    const [feedback, setFeedback] = useState('');
    const { user } = useAuth();

    const handleAction = async () => {
        if (!user) {
            setFeedback('Please sign in to participate in group deals.');
            return;
        }
        setLoadingAction(true);
        setFeedback('');
        try {
            const res = await api.post(
                activeGroup
                    ? `/group-deals/groups/${activeGroup.id}/join`
                    : `/group-deals/${deal.id}/start`,
                { userId: user.id }
            );

            if (res.ok) {
                setFeedback(activeGroup ? 'Joined group! Check My Group Buys in your dashboard.' : 'Group started! Share with friends.');
            } else {
                const err = await res.json();
                setFeedback(err.error || 'Could not join group deal.');
            }
        } catch (error) {
            console.error(error);
            setFeedback('Network error. Please retry.');
        } finally {
            setLoadingAction(false);
        }
    };

    const handleWhatsAppShare = () => {
        const text = `Hey! Join my group buy for "${deal.title}" on Farmmerce for just ₦${deal.discountPrice.toLocaleString()}! We need ${deal.minParticipants - memberCount} more people. Join here: ${window.location.origin}/market`;
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
            className={`brand-deal-card bg-white/[0.06] border ${
                activeGroup ? 'border-brand-light/40' : 'border-white/12'
            } rounded-2xl overflow-hidden`}
        >
            {/* Product image strip */}
            <div className="relative h-28 overflow-hidden bg-black/20">
                <ProductImage
                    src={deal.imageUrl || deal.product?.imageUrl}
                    alt={deal.title}
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                    <p className="text-white font-extrabold text-sm leading-tight line-clamp-1">{deal.title}</p>
                    <span className="bg-brand-light text-brand-dark px-2 py-0.5 rounded-md font-extrabold text-[10px] shrink-0">
                        SAVE ₦{(deal.originalPrice - deal.discountPrice).toLocaleString()}
                    </span>
                </div>
            </div>

            <div className="p-3.5 space-y-3">
                {/* Price row */}
                <p className="deal-price-label">Group price per participant</p>
                <div className="flex items-baseline gap-2">
                    <span className="text-brand-light font-extrabold text-lg">
                        ₦{Number(deal.discountPrice).toLocaleString()}
                    </span>
                    <span className="text-white/45 text-xs line-through">
                        ₦{Number(deal.originalPrice).toLocaleString()}
                    </span>
                </div>

                {/* Progress */}
                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-1.5 text-brand-yellow text-[11px] font-bold">
                            <Users className="w-3.5 h-3.5" />
                            <span>
                                {memberCount}/{deal.minParticipants} Joined
                            </span>
                        </div>
                        <div className="flex items-center gap-1 text-white/60 text-[11px] font-semibold">
                            <Timer className="w-3.5 h-3.5" />
                            <span>
                                {countdown
                                    ? `${String(countdown.h).padStart(2, '0')}:${String(countdown.m).padStart(2, '0')}:${String(countdown.s).padStart(2, '0')}`
                                    : 'Expired'}
                            </span>
                        </div>
                    </div>
                    <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.7, ease: 'easeOut' }}
                            className={`h-full rounded-full ${isSuccess ? 'bg-brand-green' : 'bg-brand-light'}`}
                        />
                    </div>
                </div>

                {/* Actions */}
                {feedback && (
                    <p role="status" className="text-[11px] font-bold text-brand-dark bg-brand-light/40 px-2.5 py-1.5 rounded-lg">
                        {feedback}
                    </p>
                )}
                {isSuccess ? (
                    <div className="flex items-center justify-center gap-2 py-2.5 bg-brand-green/20 border border-brand-green/40 text-brand-light rounded-xl text-xs font-extrabold uppercase tracking-wider">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Deal Unlocked</span>
                    </div>
                ) : (
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={handleAction}
                            disabled={loadingAction || !countdown}
                            className={`flex-1 py-2.5 rounded-xl font-extrabold uppercase tracking-wider text-[11px] transition-all flex items-center justify-center gap-1.5 ${
                                !countdown
                                    ? 'bg-white/10 text-white/40 cursor-not-allowed'
                                    : 'bg-brand-light text-brand-dark hover:bg-white cursor-pointer'
                            }`}
                        >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>
                                {loadingAction
                                    ? 'Please wait…'
                                    : !countdown
                                      ? 'Expired'
                                      : memberCount > 0
                                        ? 'Join Group'
                                        : 'Start Group'}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={handleWhatsAppShare}
                            aria-label="Share group deal on WhatsApp"
                            title="Share on WhatsApp"
                            className="px-3 py-2.5 bg-white/10 border border-white/15 text-white rounded-xl font-extrabold text-[11px] hover:bg-[#25D366] hover:border-[#25D366] transition-all flex items-center gap-1 cursor-pointer"
                        >
                            <Share2 size={13} />
                            <span>Share</span>
                        </button>
                    </div>
                )}
            </div>
        </motion.div>
    );
}
