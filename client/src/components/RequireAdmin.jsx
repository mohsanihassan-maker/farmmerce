import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RequireAdmin = () => {
    const { user, loading } = useAuth();

    if (loading) return <div className="p-8 text-center text-primary">Loading...</div>;

    // Must be logged in AND have ADMIN role
    if (!user || user.role !== 'ADMIN') {
        return <Navigate to="/dashboard" replace />;
    }

    return <Outlet />;
};

export default RequireAdmin;
