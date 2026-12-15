import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, User, ArrowRight, Eye, EyeOff, Leaf, ShoppingBag, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { API_URL } from '../config';
import { supabase } from '../supabase';
import Logo from '../components/Logo';

export default function Register() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role] = useState('BUYER');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setNotice('');
        setLoading(true);

        try {
            const trimmedEmail = email.trim();
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: trimmedEmail,
                password,
                options: { data: { full_name: name, role } },
            });
            if (authError) throw authError;

            const accessToken = authData.session?.access_token;
            const response = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
                },
                body: JSON.stringify({ name, email: trimmedEmail, password }),
            });

            if (response.ok) {
                const data = await response.json();
                if (authData.session && data.user?.id) {
                    login(data.user, authData.session.access_token);
                    navigate('/dashboard');
                    return;
                }
            }

            setNotice('Registration successful! Please check your email for a confirmation link before signing in.');
        } catch (err: any) {
            let msg = err.message || 'Failed to register. Please try again.';
            if (msg.toLowerCase().includes('rate limit')) {
                msg = 'Too many attempts. Please wait a few minutes and try again.';
            }
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#FAF8F5] flex flex-col lg:flex-row font-sans">
            {/* Mobile Brand Header */}
            <div className="lg:hidden bg-[#173f32] px-5 pt-5 pb-12 relative overflow-hidden">
                <div className="absolute inset-0 opacity-[0.12] pointer-events-none">
                    <div aria-hidden="true" className="brand-seed-pattern" />
                </div>
                <div className="relative z-10 flex items-center justify-between mb-6">
                    <Link to="/" className="inline-flex items-center min-h-[44px]">
                        <Logo variant="light" className="h-8 w-36" />
                    </Link>
                    <Link
                        to="/market"
                        className="inline-flex items-center gap-1 min-h-[44px] px-2 text-xs font-bold text-white/80 hover:text-brand-light transition-colors"
                    >
                        <span>Browse Market</span>
                        <ArrowRight size={13} />
                    </Link>
                </div>
                <div className="relative z-10">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-brand-light text-[11px] font-bold mb-3 border border-brand-light/20">
                        <Leaf size={11} />
                        <span>Join the Marketplace</span>
                    </span>
                    <h1 className="font-display text-2xl sm:text-3xl text-white leading-[1.12] tracking-tight">
                        Fresh food.{' '}
                        <span className="italic text-brand-light font-serif font-normal">Fair, transparent sourcing.</span>
                    </h1>
                </div>
            </div>

            {/* Desktop Left Panel — Brand & Value Proposition */}
            <motion.div
                initial={{ x: -30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="brand-account-story hidden lg:flex lg:w-[46%] bg-[#173f32] flex-col justify-between p-12 relative overflow-hidden"
            >
                <div className="absolute inset-0 opacity-[0.05] pointer-events-none">
                    <div aria-hidden="true" className="brand-seed-pattern" />
                </div>
                <div className="absolute top-0 left-0 w-80 h-80 bg-brand-light/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl pointer-events-none" />
                <div className="absolute bottom-0 right-0 w-96 h-96 bg-brand-green/15 rounded-full translate-x-1/3 translate-y-1/3 blur-3xl pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between">
                    <Link to="/" className="inline-flex items-center gap-2">
                        <Logo variant="light" className="h-9 w-44" />
                    </Link>
                    <Link
                        to="/market"
                        className="text-xs font-bold text-white/70 hover:text-brand-light transition-colors inline-flex items-center gap-1"
                    >
                        <span>Browse Market</span>
                        <ArrowRight size={13} />
                    </Link>
                </div>

                <div className="relative z-10 space-y-8 my-auto py-8">
                    <div>
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-brand-light text-xs font-bold mb-4 border border-brand-light/20">
                            <Leaf size={12} />
                            <span>Join the Marketplace</span>
                        </span>
                        <h1 className="text-4xl xl:text-5xl font-extrabold text-white tracking-tight leading-[1.08] mb-4">
                            Fresh food.{' '}
                            <span className="text-brand-light">Fair, transparent sourcing.</span>
                        </h1>
                        <p className="text-white/70 text-sm xl:text-base leading-relaxed max-w-md">
                            Create your buyer account to shop fresh harvests, family food bundles, and group deals—or apply to sell as a partner farm from your dashboard.
                        </p>
                    </div>

                    <div className="space-y-3 pt-2">
                        {[
                            { icon: Leaf, text: 'Farmmerce Direct & independent partner farms' },
                            { icon: ShoppingBag, text: 'Harvest Lite, Standard, Pro & Feast family bundles' },
                        ].map(({ icon: Icon, text }) => (
                            <div
                                key={text}
                                className="flex items-center gap-3 bg-white/[0.06] border border-white/10 rounded-2xl p-3.5 max-w-md"
                            >
                                <div className="w-8 h-8 bg-brand-light text-brand-dark rounded-xl flex items-center justify-center shrink-0">
                                    <Icon size={15} />
                                </div>
                                <p className="text-xs sm:text-sm text-white/85 font-semibold">{text}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="relative z-10 text-xs text-white/45 flex items-center justify-between border-t border-white/10 pt-6">
                    <span>© {new Date().getFullYear()} Farmmerce</span>
                    <span>Direct &amp; Independent Sellers</span>
                </div>
            </motion.div>

            {/* Form Column — Shared Card for Phone & Desktop */}
            <div className="flex-1 flex flex-col justify-start lg:justify-center items-center px-4 sm:px-8 lg:px-12 -mt-6 lg:mt-0 pb-10 lg:py-12 relative z-10">
                <div className="w-full max-w-md">
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45 }}
                        className="bg-white rounded-2xl border border-brand-dark/10 shadow-[0_12px_32px_-12px_rgba(23,63,50,0.12)] p-6 sm:p-9"
                    >
                        <div className="mb-6 sm:mb-7">
                            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-green">
                                Get Started
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark tracking-tight mt-1">
                                Create account
                            </h2>
                            <p className="mt-1.5 text-xs sm:text-sm text-brand-dark/60 font-medium">
                                Start shopping fresh farm produce and family bundles
                            </p>
                        </div>

                        <form className="space-y-4" onSubmit={handleSubmit}>
                            {/* Name */}
                            <div>
                                <label
                                    htmlFor="name"
                                    className="block text-[11px] font-extrabold text-brand-dark/70 uppercase tracking-wider mb-1.5"
                                >
                                    Full Name
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
                                        <User className="h-4 w-4 text-brand-dark/40" />
                                    </div>
                                    <input
                                        id="name"
                                        name="name"
                                        type="text"
                                        autoComplete="name"
                                        required
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="block w-full min-h-[48px] pl-10 pr-4 py-3 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-brand-dark placeholder:text-brand-dark/35 focus:outline-none focus:bg-white focus:border-brand-green focus:ring-2 focus:ring-brand-green/15 text-base sm:text-sm font-semibold transition-all"
                                        placeholder="Enter your full name"
                                    />
                                </div>
                            </div>

                            {/* Email */}
                            <div>
                                <label
                                    htmlFor="email"
                                    className="block text-[11px] font-extrabold text-brand-dark/70 uppercase tracking-wider mb-1.5"
                                >
                                    Email address
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
                                        <Mail className="h-4 w-4 text-brand-dark/40" />
                                    </div>
                                    <input
                                        id="email"
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="block w-full min-h-[48px] pl-10 pr-4 py-3 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-brand-dark placeholder:text-brand-dark/35 focus:outline-none focus:bg-white focus:border-brand-green focus:ring-2 focus:ring-brand-green/15 text-base sm:text-sm font-semibold transition-all"
                                        placeholder="you@example.com"
                                    />
                                </div>
                            </div>

                            {/* Password */}
                            <div>
                                <label
                                    htmlFor="password"
                                    className="block text-[11px] font-extrabold text-brand-dark/70 uppercase tracking-wider mb-1.5"
                                >
                                    Password
                                </label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
                                        <Lock className="h-4 w-4 text-brand-dark/40" />
                                    </div>
                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? 'text' : 'password'}
                                        autoComplete="new-password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="block w-full min-h-[48px] pl-10 pr-12 py-3 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-brand-dark placeholder:text-brand-dark/35 focus:outline-none focus:bg-white focus:border-brand-green focus:ring-2 focus:ring-brand-green/15 text-base sm:text-sm font-semibold transition-all"
                                        placeholder="Create a strong password"
                                    />
                                    <button
                                        type="button"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 w-11 flex items-center justify-center text-brand-dark/45 hover:text-brand-dark transition-colors cursor-pointer"
                                    >
                                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                    </button>
                                </div>
                            </div>

                            {/* Error / Notice */}
                            {notice && (
                                <motion.div
                                    role="status"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    className="rounded-xl border px-4 py-3 bg-brand-light/30 border-brand-green/30 text-brand-dark"
                                >
                                    <p className="text-xs sm:text-sm font-bold">{notice}</p>
                                </motion.div>
                            )}
                            {error && (
                                <motion.div
                                    role="alert"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    className="rounded-xl border px-4 py-3 bg-brand-red/10 border-brand-red/25 text-brand-red"
                                >
                                    <p className="text-xs sm:text-sm font-bold">{error}</p>
                                </motion.div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full min-h-[48px] flex items-center justify-center gap-2 py-3.5 px-6 bg-brand-dark text-brand-light rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all shadow-md disabled:opacity-50 active:scale-[0.99] mt-2 cursor-pointer"
                            >
                                {loading ? (
                                    <div className="w-4 h-4 border-2 border-brand-light/30 border-t-brand-light rounded-full animate-spin" />
                                ) : (
                                    <>
                                        <span>Create Account</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                )}
                            </button>
                        </form>

                        <p className="mt-6 pt-5 border-t border-brand-dark/[0.08] text-center text-xs sm:text-sm text-brand-dark/60">
                            Already have an account?{' '}
                            <Link to="/login" className="font-extrabold text-brand-dark hover:text-brand-green transition-colors">
                                Sign in
                            </Link>
                        </p>
                    </motion.div>

                    <div className="mt-4 text-center">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 text-xs font-bold text-brand-dark/65 hover:text-brand-dark transition-colors"
                        >
                            <ArrowLeft size={14} />
                            <span>Back to home</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
