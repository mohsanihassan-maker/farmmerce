import ProductImage from '../components/ProductImage';
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { MapPin, Star, Package, ArrowLeft, ShieldCheck, MessageCircle, Calendar, Trophy } from 'lucide-react';
import { motion } from 'framer-motion';
import { API_URL } from '../config';

export default function FarmerProfile() {
    const { id } = useParams();
    const { addToCart } = useCart();
    const [farmer, setFarmer] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) return;
        setLoading(true);
        fetch(`${API_URL}/users/${id}/profile`)
            .then((res) => {
                if (!res.ok) throw new Error('Profile not found');
                return res.json();
            })
            .then((data) => {
                if (data && data.id) setFarmer(data);
                else setFarmer(null);
                setLoading(false);
            })
            .catch(() => {
                setFarmer(null);
                setLoading(false);
            });
    }, [id]);

    const handleAddToCart = (productId: number) => {
        const product = farmer?.products?.find((p: any) => p.id === productId);
        if (product) addToCart(product);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-2 border-brand-dark border-t-transparent" />
            </div>
        );
    }

    if (!farmer) {
        return (
            <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center gap-4 p-6 text-center">
                <p className="text-xl font-extrabold text-brand-dark">Seller profile not found</p>
                <Link
                    to="/market"
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-dark text-brand-light rounded-xl text-xs font-extrabold uppercase tracking-wider"
                >
                    <ArrowLeft size={14} />
                    <span>Back to Marketplace</span>
                </Link>
            </div>
        );
    }

    const avgRating = farmer.avgRating ?? 0;
    const totalReviews = farmer.totalReviews ?? 0;

    return (
        <div className="bg-[#FAF8F5] min-h-screen font-sans flex flex-col">
            <Navbar />

            {/* Hero Banner */}
            <div className="relative h-64 md:h-72 w-full overflow-hidden bg-brand-dark">
                <ProductImage
                    src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-1.2.1&auto=format&fit=crop&w=1600&q=80"
                    alt="Farm Banner"
                    className="w-full h-full object-cover opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/50 to-transparent" />
            </div>

            {/* Profile Info Header */}
            <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 -mt-20 relative z-10">
                <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-brand-dark/10">
                    <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
                        {/* Avatar */}
                        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-brand-dark text-brand-light flex items-center justify-center text-4xl font-extrabold border-4 border-white shadow-md flex-shrink-0">
                            {farmer.name?.[0] ?? 'F'}
                        </div>

                        <div className="flex-1 min-w-0">
                            <Link
                                to="/market"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-dark/55 hover:text-brand-dark mb-1.5 transition-colors"
                            >
                                <ArrowLeft size={13} />
                                <span>Back to Marketplace</span>
                            </Link>
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-brand-dark tracking-tight">
                                    {farmer.profile?.farmName || farmer.name}
                                </h1>
                                <span className="inline-flex items-center gap-1 px-3 py-1 bg-brand-light/40 text-brand-dark text-xs font-extrabold uppercase rounded-full border border-brand-dark/15">
                                    <ShieldCheck size={13} className="text-brand-green" />
                                    <span>Partner Seller</span>
                                </span>
                                {avgRating >= 4.5 && totalReviews >= 3 && (
                                    <span className="inline-flex items-center gap-1 px-3 py-1 bg-brand-yellow/35 text-brand-dark text-xs font-extrabold uppercase rounded-full border border-brand-yellow-dark/30">
                                        <Trophy size={13} />
                                        <span>Top Rated Grower</span>
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-5 mt-3">
                                {farmer.profile?.location && (
                                    <div className="flex items-center gap-1.5 text-brand-dark/65 text-xs sm:text-sm font-bold">
                                        <MapPin size={15} className="text-brand-green" />
                                        <span>{farmer.profile.location}</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5 text-brand-dark/65 text-xs sm:text-sm font-bold">
                                    <Calendar size={15} className="text-brand-green" />
                                    <span>
                                        Since{' '}
                                        {new Date(farmer.createdAt || Date.now()).toLocaleDateString(undefined, {
                                            month: 'short',
                                            year: 'numeric',
                                        })}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="flex text-amber-400">
                                        {[1, 2, 3, 4, 5].map((s) => (
                                            <Star
                                                key={s}
                                                size={14}
                                                className={
                                                    s <= Math.round(avgRating)
                                                        ? 'fill-current'
                                                        : 'text-brand-dark/15'
                                                }
                                            />
                                        ))}
                                    </div>
                                    <span className="text-brand-dark font-extrabold text-xs sm:text-sm">
                                        {avgRating.toFixed(1)}
                                    </span>
                                    <span className="text-brand-dark/50 text-xs font-semibold">
                                        ({totalReviews} reviews)
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="w-full md:w-auto flex gap-2.5 pt-2 md:pt-0">
                            <button
                                type="button"
                                onClick={() => document.getElementById('current-harvests')?.scrollIntoView({ behavior: 'smooth' })}
                                className="flex-1 md:flex-none px-5 py-3 bg-brand-dark text-brand-light rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                            >
                                <Package size={16} />
                                <span>View Harvests ({farmer.products?.length || 0})</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <main className="brand-commerce-main flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Sidebar: Farmer Stats & Story */}
                    <div className="lg:col-span-4 space-y-6">
                        <section className="bg-white rounded-3xl p-6 sm:p-7 border border-brand-dark/10 shadow-xs">
                            <h3 className="text-base font-extrabold text-brand-dark mb-3 uppercase tracking-wider">
                                About the Grower
                            </h3>
                            <p className="text-brand-dark/70 text-sm leading-relaxed whitespace-pre-line">
                                {farmer.profile?.bio ||
                                    'We are a local farm dedicated to providing fresh produce to our community. Every harvest is handled with care to maintain quality from field to kitchen.'}
                            </p>
                            <div className="mt-5 pt-4 border-t border-brand-dark/[0.08] text-brand-dark/50 italic text-xs">
                                &ldquo;Quality produce, straight from our fields to your home.&rdquo;
                            </div>
                        </section>

                        <section className="bg-[#F3F6F3] rounded-3xl p-6 sm:p-7 border border-brand-dark/10">
                            <h3 className="text-base font-extrabold text-brand-dark mb-4 uppercase tracking-wider">
                                Farm Details
                            </h3>
                            <div className="space-y-3.5 text-sm">
                                <div className="flex justify-between items-center">
                                    <span className="text-brand-dark/60 font-medium">Location</span>
                                    <span className="text-brand-dark font-bold">
                                        {farmer.profile?.location || 'Location not provided'}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-brand-dark/60 font-medium">Member Since</span>
                                    <span className="text-brand-dark font-bold">
                                        {new Date(farmer.createdAt || Date.now()).toLocaleDateString(undefined, {
                                            month: 'short',
                                            year: 'numeric',
                                        })}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-brand-dark/60 font-medium">Marketplace Status</span>
                                    <span className="px-2.5 py-0.5 bg-brand-light text-brand-dark text-[10px] font-extrabold uppercase rounded-full border border-brand-dark/15">
                                        Active Supplier
                                    </span>
                                </div>
                            </div>
                        </section>

                        <section className="bg-white rounded-3xl p-6 sm:p-7 border border-brand-dark/10 shadow-xs">
                            <h3 className="text-base font-extrabold text-brand-dark mb-4 uppercase tracking-wider">
                                Recent Reviews
                            </h3>
                            <div className="space-y-4">
                                {farmer.reviews?.length > 0 ? (
                                    farmer.reviews.slice(0, 3).map((r: any) => (
                                        <div
                                            key={r.id}
                                            className="pb-4 border-b border-brand-dark/[0.08] last:border-0 last:pb-0"
                                        >
                                            <div className="flex items-center justify-between mb-1">
                                                <p className="text-xs font-extrabold text-brand-dark">
                                                    {r.user?.name || 'Customer'}
                                                </p>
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
                                            <p className="text-xs text-brand-dark/65 leading-relaxed italic">
                                                &ldquo;{r.comment}&rdquo;
                                            </p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-brand-dark/45 text-center py-4">No reviews yet.</p>
                                )}
                            </div>
                        </section>
                    </div>

                    {/* Products Grid */}
                    <div id="current-harvests" className="lg:col-span-8">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl sm:text-2xl font-extrabold text-brand-dark flex items-center gap-2.5">
                                <Package size={22} className="text-brand-green" />
                                <span>Current Harvests ({farmer.products?.length || 0})</span>
                            </h2>
                        </div>
                        {farmer.products?.length > 0 ? (
                            <motion.div
                                className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                            >
                                {farmer.products.map((product: any) => (
                                    <ProductCard key={product.id} product={product} onAddToCart={handleAddToCart} />
                                ))}
                            </motion.div>
                        ) : (
                            <div className="text-center py-16 bg-white rounded-3xl border border-brand-dark/10">
                                <p className="text-brand-dark/50 font-semibold text-sm">
                                    No products listed currently.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
