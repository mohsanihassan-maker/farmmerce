import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Lock, ArrowRight, Eye, EyeOff, CheckCircle, Leaf } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../supabase';
import { API_URL } from '../config';
import Logo from '../components/Logo';

export default function ResetPassword() {
    const { token } = useParams<{ token?: string }>();
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [verifying, setVerifying] = useState(true);

    useEffect(() => {
        const checkSession = async () => {
            const timeoutId = setTimeout(() => {
                if (verifying) {
                    setVerifying(false);
                }
            }, 5000);

            try {
                if (token) {
                    setVerifying(false);
                    clearTimeout(timeoutId);
                    return;
                }

                const params = new URLSearchParams(window.location.search);
                const errorCode = params.get('error_code');
                const errorDescription = params.get('error_description');

                if (errorCode) {
                    if (errorCode === 'otp_expired') {
                        setError('The reset link has expired. Please request a new one.');
                    } else {
                        setError(`Authentication error: ${errorDescription || errorCode}`);
                    }
                    setVerifying(false);
                    clearTimeout(timeoutId);
                    return;
                }

                const { data, error: sbError } = await supabase.auth.getSession();
                if (sbError) throw sbError;

                if (!data.session) {
                    setError('Invalid or expired reset link. Please request a new one.');
                }
            } catch (err: any) {
                console.error('ResetPassword: Session check failed:', err);
                setError('Failed to verify reset link. Please try again.');
            } finally {
                setVerifying(false);
                clearTimeout(timeoutId);
            }
        };
        checkSession();
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setLoading(true);

        try {
            if (token) {
                const response = await fetch(`${API_URL}/auth/reset-password/${token}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ password }),
                });

                const data = await response.json();
                if (!response.ok) {
                    throw new Error(data.error || 'Failed to reset password');
                }
            } else {
                const { error: resetError } = await supabase.auth.updateUser({
                    password: password,
                });

                if (resetError) {
                    throw resetError;
                }
            }

            setSuccess(true);
            setTimeout(() => {
                navigate('/login');
            }, 3000);
        } catch (err: any) {
            setError(err.message || 'Failed to reset password');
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

                <Link to="/" className="relative z-10 inline-flex items-center gap-2">
                    <Logo variant="light" className="h-9 w-44" />
                </Link>

                <div className="relative z-10 my-auto py-8">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-brand-light text-xs font-bold mb-4 border border-brand-light/20">
                        <Leaf size={12} />
                        <span>Security Update</span>
                    </span>
                    <h1 className="text-4xl xl:text-5xl font-extrabold text-white tracking-tight leading-[1.08] mb-4">
                        Choose a new{' '}
                        <span className="text-brand-light">secure password.</span>
                    </h1>
                    <p className="text-white/70 text-sm xl:text-base leading-relaxed max-w-md">
                        Once updated, you will be redirected to sign in to your Farmmerce account.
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
                                        Password Reset
                                    </span>
                                    <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-dark tracking-tight mt-1">
                                        Create new password
                                    </h2>
                                    <p className="mt-1 text-xs sm:text-sm text-brand-dark/60 font-medium">
                                        Please enter and confirm your new password below.
                                    </p>
                                </div>

                                <form className="space-y-5" onSubmit={handleSubmit}>
                                    <div>
                                        <label
                                            htmlFor="password"
                                            className="block text-xs font-extrabold text-brand-dark/70 uppercase tracking-wider mb-1.5"
                                        >
                                            New Password
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
                                                <Lock className="h-4 w-4 text-brand-dark/40" aria-hidden="true" />
                                            </div>
                                            <input
                                                id="password"
                                                name="password"
                                                type={showPassword ? 'text' : 'password'}
                                                required
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                className="block w-full pl-10 pr-11 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-brand-dark placeholder:text-brand-dark/35 focus:outline-none focus:bg-white focus:border-brand-green text-sm font-semibold transition-all"
                                                placeholder="••••••••"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute inset-y-0 right-3.5 flex items-center text-brand-dark/40 hover:text-brand-dark transition-colors cursor-pointer"
                                            >
                                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="confirmPassword"
                                            className="block text-xs font-extrabold text-brand-dark/70 uppercase tracking-wider mb-1.5"
                                        >
                                            Confirm New Password
                                        </label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
                                                <Lock className="h-4 w-4 text-brand-dark/40" aria-hidden="true" />
                                            </div>
                                            <input
                                                id="confirmPassword"
                                                name="confirmPassword"
                                                type={showPassword ? 'text' : 'password'}
                                                required
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                className="block w-full pl-10 pr-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-brand-dark placeholder:text-brand-dark/35 focus:outline-none focus:bg-white focus:border-brand-green text-sm font-semibold transition-all"
                                                placeholder="••••••••"
                                            />
                                        </div>
                                    </div>

                                    {error && (
                                        <div
                                            role="alert"
                                            className="rounded-xl bg-brand-red/10 border border-brand-red/25 px-4 py-3"
                                        >
                                            <p className="text-xs sm:text-sm font-bold text-brand-red">{error}</p>
                                        </div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="w-full flex items-center justify-center gap-2 py-3.5 px-6 bg-brand-dark text-brand-light rounded-xl font-extrabold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all shadow-md disabled:opacity-50 cursor-pointer"
                                    >
                                        <span>{loading ? 'Updating…' : 'Reset Password'}</span>
                                        {!loading && <ArrowRight className="h-4 w-4" />}
                                    </button>
                                </form>
                            </>
                        ) : (
                            <div className="text-center py-4">
                                <div className="inline-flex items-center justify-center w-16 h-16 bg-brand-light/40 rounded-2xl mb-5 border border-brand-dark/10">
                                    <CheckCircle className="h-8 w-8 text-brand-dark" />
                                </div>
                                <h2 className="text-2xl font-extrabold text-brand-dark mb-2">Password Updated!</h2>
                                <p className="text-brand-dark/60 text-xs sm:text-sm mb-6">
                                    Your password has been reset. Redirecting you to sign in…
                                </p>
                                <Link
                                    to="/login"
                                    className="inline-flex items-center gap-2 py-3 px-6 bg-brand-dark text-brand-light rounded-xl text-xs font-extrabold uppercase tracking-wider hover:bg-brand-green hover:text-white transition-colors"
                                >
                                    <span>Continue to Sign In</span>
                                    <ArrowRight size={14} />
                                </Link>
                            </div>
                        )}
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
