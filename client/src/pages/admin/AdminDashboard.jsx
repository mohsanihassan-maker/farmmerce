import React from 'react';
import { Users, DollarSign, ShoppingBag, TrendingUp } from 'lucide-react';

const StatCard = ({ title, value, icon: Icon, color, trend }) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-100 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-4">
            <div className={`p-3 rounded-xl ${color} bg-opacity-20`}>
                <Icon size={24} className={color.replace('bg-', 'text-')} />
            </div>
            <span className={`text-xs font-bold px-2 py-1 rounded-full ${trend >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {trend > 0 ? '+' : ''}{trend}%
            </span>
        </div>
        <h3 className="text-neutral-500 text-sm font-medium">{title}</h3>
        <p className="text-3xl font-bold text-neutral-900 mt-1">{value}</p>
    </div>
);

const AdminDashboard = () => {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-primary">Dashboard Overview</h1>
                <p className="text-neutral-500">Welcome back! Here's what's happening today.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Users"
                    value="1,284"
                    icon={Users}
                    color="bg-primary text-primary"
                    trend={12}
                />
                <StatCard
                    title="Total Revenue"
                    value="$45,231"
                    icon={DollarSign}
                    color="bg-secondary text-secondary"
                    trend={8.5}
                />
                <StatCard
                    title="Active Orders"
                    value="356"
                    icon={ShoppingBag}
                    color="bg-earthy-russet text-earthy-russet"
                    trend={-2.4}
                />
                <StatCard
                    title="Growth"
                    value="24.5%"
                    icon={TrendingUp}
                    color="bg-accent text-primary"
                    trend={4.1}
                />
            </div>

            {/* Recent Activity Placeholder */}
            <div className="bg-white rounded-2xl shadow-sm border border-neutral-100 p-6">
                <h2 className="text-lg font-bold text-neutral-800 mb-4">Recent Activity</h2>
                <div className="h-40 flex items-center justify-center text-neutral-400 bg-neutral-50 rounded-xl border border-dashed border-neutral-200">
                    Chart / Activity Feed will go here
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
