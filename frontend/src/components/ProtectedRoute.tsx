import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ roles }: { roles?: string[] }) {
    const { isAuthenticated, loading, user } = useAuth();

    if (loading) {
        return (
            <div className="flex flex-col justify-center items-center h-screen bg-[#FAF8F5] gap-3">
                <div className="animate-spin rounded-full h-11 w-11 border-2 border-brand-dark/15 border-t-brand-dark"></div>
                <span className="text-xs font-bold uppercase tracking-widest text-brand-dark/50">Loading Workspace…</span>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (roles && (!user || !roles.includes(user.role))) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
}
