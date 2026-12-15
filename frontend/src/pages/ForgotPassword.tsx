import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft, CheckCircle, Leaf } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../supabase';
import { API_URL } from '../config';
import Logo from '../components/Logo';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const trimmedEmail = email.trim();
            const response = await fetch(`${API_URL}/auth/forgot-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: trimmedEmail })
            });
            if (response.ok) {
                setSuccess(true);
                return;
            }
            if (response.status === 503) {
                const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
                    redirectTo: `${window.location.origin}/reset-password`,
                });
                if (resetError) throw resetError;
                setSuccess(true);
                return;
            }
            const errBody = await response.json().catch(() => ({}));
            throw new Error(errBody.error || 'Failed to request password reset');
        } catch (err: any) {
            setError(err.message || 'Failed to request password reset');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="brand-account-page min-h-screen bg-[#FAF8F5] flex font-sans overflow-hidden">
            {/* Left Panel */}
            <motion.div
                initial={{ x: -30, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="brand-account-story hidden lg:flex lg:w-[46%] bg-brand-dark flex-col justify-between p-12 relative overflow-hidden"
            >
                <div className="absolute inset-0 opacity-[0.05] pointer-events-none">
                    <div aria-hidden="true" className="brand-seed-pattern" />
                </div>
                <div className="absolute top-0 left-0 w-80 h-80 bg-brand-light/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl pointer-events-none" />

                <Link to="/" className="relative z-10 inline-flex items-center gap-2">
                    <Logo variant="light" className="h-9 w-44" />
                </Link>

                <div className="relative z-10 my-auto py-8">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-brand-light text-xs font-bold mb-4 border border-brand-light/20">
                        <Leaf size={12} />
                        <span>Account Recovery</span>
                    </span>
                    <h1 className="text-4xl xl:text-5xl font-extrabold text-white tracking-tight leading-[1.08] mb-4">
                        Reset your{' '}
                        <span className="text-brand-light">account password.</span>
                    </h1>
                    <p className="text-white/70 text-sm xl:text-base leading-relaxed max-w-md">
                        Enter the email linked to your Farmmerce account and we will send a secure password recovery link.
                    </p>
                </div>

                <div className="relative z-10 text-xs text-white/45 flex items-center justify-between border-t border-white/10 pt-6">
                    <span>© {new Date().getFullYear()} Farmmerce</span>
                    <span>Secure Authentication</span>
                </div>
            </motion.div>

            {/* Right Panel */}
            <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 lg:px-12 py-12">
                <div className="w-full max-w-md">
                    <div className="flex items-center justify-between lg:hidden mb-8">
                        <Link to="/">
                            <Logo variant="dark" className="h-8 w-36" />
                        </Link>
                        <Link
                            to="/login"
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-dark/65 hover:text-brand-dark"
                        >
                            <ArrowLeft size={14} />
                            <span>Back to Login</span>
                        </Link>
                    </div>

                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45 }}
                        className="bg-white p-7 sm:p-10 rounded-3xl border border-brand-dark/10 shadow-[0_16px_40px_-15px_rgba(1,63,49,0.1)]"
                    >
                        {!success ? (
                            <>
                                <div className="mb-8">
                                    <span className="text-xs font-extrabold uppercase tracking-wider text-brand-green">
                                        Password Recovery
                                    </span>
                                    <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark tracking-tight mt-1">
                                        Forgot password?
                                    </h2>
                                    <p className="mt-1 text-xs sm:text-sm text-brand-dark/60 font-medium">
                                        Enter your email and we&apos;ll send you a reset link.
                                    </p>
                                </div>

                                <form className="space-y-5" onSubmit={handleSubmit}>
                                    <div>
                                        <label
                                            htmlFor="email"
                                            className="block text-xs font-extrabold text-brand-dark/70 uppercase tracking-wider mb-1.5"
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
                                                required
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="block w-full pl-10 pr-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-brand-dark placeholder:text-brand-dark/35 focus:outline-none focus:bg-white focus:border-brand-green text-sm font-semibold transition-all"
                                                placeholder="you@example.com"
                                            />
                                        </div>
                                    </div>

                                    {error && (
                                        <motion.div
                                            role="alert"
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            className="rounded-xl bg-brand-red/10 border border-brand-red/25 px-4 py-3"
                                        >
                                            <p className="text-xs sm:text-sm font-bold text-brand-red">{error}</p>
                                        </motion.div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full flex items-center justify-center gap-2 py-3.5 px-6 bg-brand-dark text-brand-light rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all shadow-md disabled:opacity-50 active:scale-[0.99] cursor-pointer"
                                    >
                                        {loading ? (
                                            <div className="w-4 h-4 border-2 border-brand-light/30 border-t-brand-light rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                <span>Send Reset Link</span>
                                                <ArrowRight className="h-4 w-4" />
                                            </>
                                        )}
                                    </button>
                                </form>

                                <div className="mt-6 pt-5 border-t border-brand-dark/[0.08] text-center">
                                    <Link
                                        to="/login"
                                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-brand-dark/70 hover:text-brand-dark transition-colors"
                                    >
                                        <ArrowLeft className="h-4 w-4" />
                                        <span>Back to Sign In</span>
                                    </Link>
                                </div>
                            </>
                        ) : (
                            <div className="text-center py-2">
                                <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-light/40 rounded-2xl mb-5 border border-brand-dark/10">
                                    <CheckCircle className="h-8 w-8 text-brand-dark" />
                                </div>

                                <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark tracking-tight mb-2">
                                    Check your email
                                </h2>
                                <p className="text-brand-dark/60 text-xs sm:text-sm mb-1">
                                    We&apos;ve sent password reset instructions to:
                                </p>
                                <p className="font-extrabold text-sm sm:text-base text-brand-dark mb-6">{email}</p>
                                <p className="text-xs text-brand-dark/55 leading-relaxed mb-8">
                                    Check your inbox and spam folder. If you had an account before March 2026 and don&apos;t receive an email,{' '}
                                    <Link
                                        to="/register"
                                        className="text-brand-green font-extrabold underline underline-offset-2"
                                    >
                                        register again
                                    </Link>{' '}
                                    with the same email to migrate your account.
                                </p>

                                <Link
                                    to="/login"
                                    className="inline-flex items-center gap-2 py-3.5 px-7 bg-brand-dark text-brand-light rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all shadow-md"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    <span>Back to Sign In</span>
                                </Link>
                            </div>
                        )}
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
