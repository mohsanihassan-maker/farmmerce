import React, { useState, useEffect } from 'react';
import { X, Star, MessageSquare, Send, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../config';
import { api } from '../api';

interface Review {
    id: number;
    rating: number;
    comment: string;
    createdAt: string;
    user: { name: string };
}

interface ReviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    productId: number;
    productName: string;
}

export default function ReviewModal({ isOpen, onClose, productId, productName }: ReviewModalProps) {
    const { user, isAuthenticated } = useAuth();
    const [reviews, setReviews] = useState<Review[]>([]);
    const [avgRating, setAvgRating] = useState(0);
    const [count, setCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [canReview, setCanReview] = useState(false);
    const [success, setSuccess] = useState(false);
    const [submitError, setSubmitError] = useState('');

    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [hoveredStar, setHoveredStar] = useState(0);

    const fetchReviews = async () => {
        try {
            const res = await fetch(`${API_URL}/products/${productId}/reviews`);
            const data = await res.json();
            setReviews(data.reviews || []);
            setAvgRating(data.avgRating || 0);
            setCount(data.count || 0);
            setLoading(false);
        } catch (err) {
            console.error('Failed to fetch reviews:', err);
            setLoading(false);
        }
    };

    const checkCanReview = async () => {
        if (!isAuthenticated || !user) {
            setCanReview(false);
            return;
        }
        try {
            const res = await api.get(`/products/${productId}/reviews/can-review`);
            if (res.ok) {
                const data = await res.json();
                setCanReview(Boolean(data.canReview));
            } else {
                setCanReview(false);
            }
        } catch {
            setCanReview(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            setLoading(true);
            setSuccess(false);
            setSubmitError('');
            fetchReviews();
            checkCanReview();
        }
    }, [isOpen, productId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated || !user) return;

        setSubmitting(true);
        setSubmitError('');
        try {
            const res = await api.post(`/products/${productId}/reviews`, { rating, comment });

            if (res.ok) {
                setSuccess(true);
                setComment('');
                fetchReviews();
            } else {
                const errData = await res.json();
                setSubmitError(errData.error || 'Failed to post review');
            }
        } catch {
            setSubmitError('Network error while posting review.');
        } finally {
            setSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div
                role="dialog"
                aria-modal="true"
                aria-label={`Reviews for ${productName}`}
                className="fixed inset-0 z-50 flex items-center justify-center p-4"
            >
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="absolute inset-0 bg-brand-dark/70 backdrop-blur-sm"
                />

                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 12 }}
                    className="relative bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-brand-dark/10 overflow-hidden flex flex-col max-h-[88vh]"
                >
                    {/* Header */}
                    <div className="p-5 sm:p-6 border-b border-brand-dark/10 flex justify-between items-center bg-[#FAF8F5]">
                        <div>
                            <h2 className="text-xl font-extrabold text-brand-dark tracking-tight">{productName}</h2>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="flex text-amber-400">
                                    {[1, 2, 3, 4, 5].map((s) => (
                                        <Star
                                            key={s}
                                            size={13}
                                            className={
                                                s <= Math.round(avgRating) ? 'fill-current' : 'text-brand-dark/15'
                                            }
                                        />
                                    ))}
                                </div>
                                <span className="text-xs font-bold text-brand-dark/60">
                                    {avgRating.toFixed(1)} ({count} reviews)
                                </span>
                            </div>
                        </div>
                        <button
                            type="button"
                            aria-label="Close reviews modal"
                            onClick={onClose}
                            className="p-2 bg-white hover:bg-brand-dark/5 rounded-full border border-brand-dark/10 transition-colors text-brand-dark/50 hover:text-brand-dark cursor-pointer"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 custom-scrollbar">
                        {/* New Review Form */}
                        {isAuthenticated ? (
                            success ? (
                                <motion.div
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-brand-light/25 p-6 rounded-2xl text-center border border-brand-dark/15"
                                >
                                    <div className="bg-brand-dark text-brand-light w-11 h-11 rounded-xl flex items-center justify-center mx-auto mb-3">
                                        <CheckCircle2 size={22} />
                                    </div>
                                    <h3 className="text-base font-extrabold text-brand-dark">Review Shared!</h3>
                                    <p className="text-brand-dark/65 text-xs mt-1">
                                        Your feedback helps buyers and {productName}&apos;s supplier.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setSuccess(false)}
                                        className="mt-3 text-xs font-extrabold text-brand-green underline cursor-pointer"
                                    >
                                        Post another review
                                    </button>
                                </motion.div>
                            ) : canReview ? (
                                <div className="bg-[#FAF8F5] p-5 rounded-2xl border border-brand-dark/10">
                                    <h3 className="text-sm font-extrabold text-brand-dark mb-3 flex items-center gap-2 uppercase tracking-wider">
                                        <MessageSquare size={15} className="text-brand-green" />
                                        <span>Write a Review</span>
                                    </h3>
                                    {submitError && (
                                        <p role="alert" className="text-xs font-bold text-brand-red mb-3 bg-brand-red/10 px-3 py-2 rounded-lg">
                                            {submitError}
                                        </p>
                                    )}
                                    <form onSubmit={handleSubmit} className="space-y-4">
                                        <div className="flex gap-1.5">
                                            {[1, 2, 3, 4, 5].map((s) => (
                                                <button
                                                    key={s}
                                                    type="button"
                                                    onMouseEnter={() => setHoveredStar(s)}
                                                    onMouseLeave={() => setHoveredStar(0)}
                                                    onClick={() => setRating(s)}
                                                    className="p-0.5 transition-transform active:scale-90 cursor-pointer"
                                                >
                                                    <Star
                                                        size={24}
                                                        className={
                                                            s <= (hoveredStar || rating)
                                                                ? 'fill-amber-400 text-amber-400'
                                                                : 'text-brand-dark/20'
                                                        }
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                        <textarea
                                            value={comment}
                                            onChange={(e) => setComment(e.target.value)}
                                            placeholder="Share your experience with this item…"
                                            className="w-full h-24 p-3.5 bg-white border border-brand-dark/15 rounded-xl focus:border-brand-green outline-none transition-all resize-none text-xs sm:text-sm font-medium text-brand-dark"
                                            required
                                        />
                                        <button
                                            type="submit"
                                            disabled={submitting}
                                            className="w-full bg-brand-dark text-brand-light py-3 rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            {submitting ? (
                                                'Posting…'
                                            ) : (
                                                <>
                                                    <span>Submit Review</span>
                                                    <Send size={14} />
                                                </>
                                            )}
                                        </button>
                                        <p className="text-[10px] text-brand-dark/50 text-center uppercase tracking-wider font-bold">
                                            Reviews are verified against delivered orders
                                        </p>
                                    </form>
                                </div>
                            ) : (
                                <div className="bg-[#FAF8F5] p-4 rounded-2xl text-center border border-brand-dark/10">
                                    <p className="text-xs text-brand-dark/65 font-semibold">
                                        Verified buyer reviews can be submitted once an order containing this item is marked Delivered.
                                    </p>
                                </div>
                            )
                        ) : (
                            <div className="bg-[#FAF8F5] p-5 rounded-2xl text-center border border-dashed border-brand-dark/15">
                                <p className="text-xs sm:text-sm text-brand-dark/60 font-semibold">
                                    Please sign in to share your product review.
                                </p>
                            </div>
                        )}

                        {/* Review List */}
                        <div className="space-y-4">
                            <h3 className="text-xs font-extrabold uppercase tracking-wider text-brand-dark/60 border-b border-brand-dark/10 pb-2">
                                Community Feedback
                            </h3>
                            {loading ? (
                                <div className="space-y-3 animate-pulse">
                                    {[1, 2].map((i) => (
                                        <div key={i} className="h-16 bg-[#FAF8F5] rounded-2xl" />
                                    ))}
                                </div>
                            ) : reviews.length > 0 ? (
                                reviews.map((r) => (
                                    <div
                                        key={r.id}
                                        className="p-4 rounded-2xl bg-[#FAF8F5] border border-brand-dark/[0.06]"
                                    >
                                        <div className="flex justify-between items-center mb-1">
                                            <p className="font-extrabold text-brand-dark text-xs">{r.user.name}</p>
                                            <div className="flex text-amber-400">
                                                {[1, 2, 3, 4, 5].map((s) => (
                                                    <Star
                                                        key={s}
                                                        size={11}
                                                        className={
                                                            s <= r.rating ? 'fill-current' : 'text-brand-dark/15'
                                                        }
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                        <p className="text-brand-dark/75 text-xs sm:text-sm italic">
                                            &ldquo;{r.comment}&rdquo;
                                        </p>
                                        <p className="text-[10px] text-brand-dark/45 font-bold mt-1.5 uppercase tracking-wider">
                                            {new Date(r.createdAt).toLocaleDateString(undefined, {
                                                month: 'short',
                                                year: 'numeric',
                                            })}
                                        </p>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-8">
                                    <MessageSquare size={32} className="mx-auto text-brand-dark/15 mb-2" />
                                    <p className="text-xs font-semibold text-brand-dark/50">
                                        Be the first to review this product!
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
