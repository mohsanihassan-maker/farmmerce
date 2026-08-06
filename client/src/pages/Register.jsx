import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Register = () => {
    const [formData, setFormData] = useState({
        email: '',
        password: '',
        name: '',
        role: 'RETAILER', // Default
        businessName: ''
    });
    const { login } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        try {
            const response = await fetch('http://localhost:5000/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Registration failed');
            }

            login(data.user, data.token);
            navigate('/dashboard');
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-neutral-50 px-4 py-12">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 border border-neutral-100">
                <div className="text-center mb-8">
                    <h2 className="text-3xl font-bold text-primary">Create Account</h2>
                    <p className="text-neutral-500 mt-2">Join the Fammerce network</p>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 text-brand-red rounded-lg text-sm border border-red-100">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-1">I am a...</label>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, role: 'FARMER' })}
                                className={`p-3 rounded-xl border font-medium transition-all ${formData.role === 'FARMER' ? 'bg-primary text-white border-primary' : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary/50'}`}
                            >
                                Farmer
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, role: 'RETAILER' })}
                                className={`p-3 rounded-xl border font-medium transition-all ${formData.role === 'RETAILER' ? 'bg-secondary text-neutral-900 border-secondary' : 'bg-white text-neutral-600 border-neutral-200 hover:border-secondary/50'}`}
                            >
                                Retailer
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-1">Full Name</label>
                        <input
                            name="name"
                            type="text"
                            required
                            className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                            value={formData.name}
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-1">Business / Farm Name</label>
                        <input
                            name="businessName"
                            type="text"
                            className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                            value={formData.businessName}
                            onChange={handleChange}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-1">Email Address</label>
                        <input
                            name="email"
                            type="email"
                            required
                            className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                            value={formData.email}
                            onChange={handleChange}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-neutral-700 mb-1">Password</label>
                        <input
                            name="password"
                            type="password"
                            required
                            className="w-full px-4 py-3 rounded-xl border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                            value={formData.password}
                            onChange={handleChange}
                        />
                    </div>
                    <button
                        type="submit"
                        className="w-full py-3 px-4 bg-primary hover:bg-primary-light text-white font-bold rounded-xl transition-colors shadow-lg shadow-primary/20"
                    >
                        Create Account
                    </button>
                </form>
                <p className="mt-6 text-center text-neutral-600">
                    Already have an account? <Link to="/login" className="text-primary font-semibold hover:text-primary-light">Sign In</Link>
                </p>
            </div>
        </div>
    );
};

export default Register;
