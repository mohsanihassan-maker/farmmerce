import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import Marketplace from './pages/Marketplace';
import Cart from './pages/Cart';
import TracePage from './pages/TracePage';
import MealPlanner from './pages/MealPlanner';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Checkout from './pages/Checkout';
import OrderHistory from './pages/OrderHistory';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import ComingSoon from './pages/ComingSoon';

import ProtectedRoute from './components/ProtectedRoute';
import AnnouncementModal from './components/AnnouncementModal';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { isSupabaseConfigured } from './supabase';
import { AlertCircle, Terminal, ArrowLeft } from 'lucide-react';
const CheckoutPreview = import.meta.env.DEV ? lazy(() => import('./pages/CheckoutPreview')) : null;
const WorkspacePreview = import.meta.env.DEV ? lazy(() => import('./pages/WorkspacePreview')) : null;

const PREVIEW_STORAGE_KEY = 'farmmerce_preview_unlocked';
const PREVIEW_SECRET = 'farmmerce2026';

function isComingSoonLocked(): boolean {
  if (import.meta.env.VITE_COMING_SOON !== 'true') return false;
  if (typeof window === 'undefined') return true;
  try {
    const params = new URLSearchParams(window.location.search);
    const preview = params.get('preview');
    if (preview === PREVIEW_SECRET) {
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, '1');
      params.delete('preview');
      const nextSearch = params.toString();
      const nextUrl = window.location.pathname + (nextSearch ? `?${nextSearch}` : '') + window.location.hash;
      window.history.replaceState({}, '', nextUrl);
      return false;
    }
    if (preview === 'off') {
      window.localStorage.removeItem(PREVIEW_STORAGE_KEY);
      return true;
    }
    return window.localStorage.getItem(PREVIEW_STORAGE_KEY) !== '1';
  } catch {
    return true;
  }
}

function App() {
  if (isComingSoonLocked()) {
    return <ComingSoon />;
  }
  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-brand-dark flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-8 text-center"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand-red/20 mb-6">
            <AlertCircle className="w-8 h-8 text-brand-red" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-4">Configuration Required</h1>
          <p className="text-white/80 mb-6 leading-relaxed">
            The application is missing critical environment variables. Please ensure the following are set in your Vercel project settings:
          </p>
          <div className="bg-black/30 rounded-lg p-4 text-left font-mono text-sm space-y-2 mb-6 border border-white/10">
            <div className="flex items-center gap-2 text-brand-light">
              <Terminal className="w-4 h-4" />
              <span>VITE_SUPABASE_URL</span>
            </div>
            <div className="flex items-center gap-2 text-brand-light">
              <Terminal className="w-4 h-4" />
              <span>VITE_SUPABASE_ANON_KEY</span>
            </div>
          </div>
          <p className="text-xs text-white/50">
            Once set, redeploy the site to apply the changes.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <NotificationProvider>
          <CartProvider>
            <BrowserRouter>
              <RoutePosition />
              <AnnouncementModal />
              <AnimatePresence mode="wait">
                <Routes>
                  {/* Public Routes */}
                  {CheckoutPreview && <Route path="/_design/checkout" element={<Suspense fallback={<p>Loading preview…</p>}><CheckoutPreview/></Suspense>}/>}
                  {WorkspacePreview && <Route path="/_design/workspace" element={<Suspense fallback={<p>Loading preview…</p>}><WorkspacePreview/></Suspense>} />}
                  <Route path="/" element={<PageWrapper><LandingPage /></PageWrapper>} />
                  <Route path="/market" element={<PageWrapper><Marketplace /></PageWrapper>} />
                  <Route path="/cart" element={<PageWrapper><Cart /></PageWrapper>} />
                  <Route path="/trace" element={<PageWrapper><TracePage /></PageWrapper>} />
                  <Route path="/trace/batch/:batchId" element={<PageWrapper><TracePage /></PageWrapper>} />
                  <Route path="/trace/:id" element={<PageWrapper><TracePage /></PageWrapper>} />
                  <Route path="/login" element={<PageWrapper><Login /></PageWrapper>} />
                  <Route path="/register" element={<PageWrapper><Register /></PageWrapper>} />
                  <Route path="/forgot-password" element={<PageWrapper><ForgotPassword /></PageWrapper>} />
                  <Route path="/reset-password/:token?" element={<PageWrapper><ResetPassword /></PageWrapper>} />

                  <Route path="/farmer/:id" element={<Navigate to="/market" replace />} />
                  <Route path="/meal-planner" element={<PageWrapper><MealPlanner /></PageWrapper>} />

                  {/* Protected Routes */}
                  <Route element={<ProtectedRoute />}>
                    <Route path="/dashboard" element={<PageWrapper><Dashboard /></PageWrapper>} />
                    <Route path="/checkout" element={<PageWrapper><Checkout /></PageWrapper>} />
                    <Route path="/orders" element={<PageWrapper><OrderHistory /></PageWrapper>} />
                  </Route>
                  <Route element={<ProtectedRoute roles={['ADMIN']} />}>
                    <Route path="/admin" element={<PageWrapper><Dashboard /></PageWrapper>} />
                  </Route>
                  <Route
                    path="*"
                    element={
                      <div className="min-h-screen bg-[#FAF8F5] flex flex-col items-center justify-center gap-4 p-6 text-center">
                        <div className="w-16 h-16 rounded-2xl bg-brand-dark/5 border border-brand-dark/10 flex items-center justify-center text-brand-dark font-extrabold text-xl">
                          404
                        </div>
                        <h1 className="text-3xl font-extrabold text-brand-dark tracking-tight">Page not found</h1>
                        <p className="text-brand-dark/60 max-w-md text-sm">
                          We couldn&apos;t find the page you were looking for. Let&apos;s get you back to the marketplace.
                        </p>
                        <Link
                          to="/"
                          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-dark text-brand-light font-bold text-sm hover:bg-brand-green hover:text-white transition-colors"
                        >
                          <ArrowLeft className="w-4 h-4" /> Return to Farmmerce
                        </Link>
                      </div>
                    }
                  />
                </Routes>
              </AnimatePresence>
            </BrowserRouter>
          </CartProvider>
        </NotificationProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

const PageWrapper = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.25 }}
  >
    {children}
  </motion.div>
);

function RoutePosition() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      else window.scrollTo(0, 0);
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
  return null;
}

export default App;
