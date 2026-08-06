import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import ProtectedRoute from './components/ProtectedRoute';
import RequireAdmin from './components/RequireAdmin';

// Layouts & Pages
import AdminLayout from './layouts/AdminLayout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Marketplace from './pages/Marketplace';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import TraceJourney from './pages/TraceJourney';
import MealPlanner from './pages/MealPlanner';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminProducts from './pages/admin/AdminProducts';
import AdminTraceability from './pages/admin/AdminTraceability';
import AdminOrders from './pages/admin/AdminOrders';

function App() {
    return (
        <AuthProvider>
            <CartProvider>
                <Router>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />

                        {/* Public Traceability Route */}
                        <Route path="/trace/:code" element={<TraceJourney />} />

                        {/* Protected Routes (Retailers/Farmers) */}
                        <Route element={<ProtectedRoute />}>
                            <Route path="/dashboard" element={<Dashboard />} />
                            <Route path="/marketplace" element={<Marketplace />} />
                            <Route path="/cart" element={<Cart />} />
                            <Route path="/checkout" element={<Checkout />} />
                            <Route path="/meal-planner" element={<MealPlanner />} />
                        </Route>

                        {/* Admin Routes */}
                        <Route element={<RequireAdmin />}>
                            <Route path="/admin" element={<AdminLayout />}>
                                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                                <Route path="dashboard" element={<AdminDashboard />} />
                                <Route path="users" element={<AdminUsers />} />
                                <Route path="products" element={<AdminProducts />} />
                                <Route path="traceability" element={<AdminTraceability />} />
                                <Route path="orders" element={<AdminOrders />} />
                                <Route path="settings" element={<div className="p-8">Settings Coming Soon</div>} />
                            </Route>
                        </Route>
                    </Routes>
                </Router>
            </CartProvider>
        </AuthProvider>
    );
}

export default App;
