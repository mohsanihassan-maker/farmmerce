import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import FarmerProductList from '../components/FarmerProductList';

const Dashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-neutral-50 px-6 py-12">
            <div className="container mx-auto">
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-primary">Dashboard</h1>
                        <p className="text-neutral-600">Welcome back, <span className="font-semibold">{user?.name}</span> ({user?.role})</p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="px-5 py-2 bg-white border border-neutral-200 text-neutral-600 rounded-xl hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-colors"
                    >
                        Log Out
                    </button>
                </header>

                <div className="grid md:grid-cols-3 gap-6">
                    {/* Stats Cards */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-100">
                        <h3 className="text-neutral-500 text-sm font-medium mb-2">Total Orders</h3>
                        <p className="text-4xl font-bold text-primary">0</p>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-100">
                        <h3 className="text-neutral-500 text-sm font-medium mb-2">Active Products</h3>
                        <p className="text-4xl font-bold text-secondary">2</p>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-100">
                        <h3 className="text-neutral-500 text-sm font-medium mb-2">Revenue</h3>
                        <p className="text-4xl font-bold text-earthy-russet">$0.00</p>
                    </div>
                </div>

                {user?.role === 'FARMER' ? (
                    <FarmerProductList />
                ) : (
                    <div className="mt-8 bg-white p-8 rounded-2xl shadow-sm border border-neutral-100 text-center py-20">
                        <p className="text-neutral-400">Marketplace Browsing Coming Soon...</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
