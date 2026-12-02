import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';
import { User, Mail, Phone, MapPin, Save, Sprout, ArrowRight, Info } from 'lucide-react';
import { motion } from 'framer-motion';
import FarmerApplicationModal from './FarmerApplicationModal';

export default function ProfileForm() {
    const { user, token, login } = useAuth();
    const [profileReady, setProfileReady] = useState(false);
    const [profileRevision, setProfileRevision] = useState(0);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        address: '',
        farmName: '',
        location: '',
        bio: ''
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [showFarmerModal, setShowFarmerModal] = useState(false);
    const [appStatus, setAppStatus] = useState<string | null>(null);

    useEffect(() => {
        if (user) {
            // Fetch latest user data
            api.get(`/users/${user.id}`)
                .then(async res => { const body = await res.json(); if (!res.ok) throw new Error(body.error || 'Profile could not be loaded.'); return body; })
                .then(data => {
                    setFormData({
                        name: data.name || '',
                        email: data.email || '',
                        phone: data.phone || '',
                        address: data.address || '',
                        farmName: data.profile?.farmName || '',
                        location: data.profile?.location || '',
                        bio: data.profile?.bio || ''
                    });
                    setAppStatus(data.profile?.applicationStatus || 'NONE');
                    setProfileReady(true);
                })
                .catch(err => setMessage(err.message));
        }
    }, [user?.id, profileRevision]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!profileReady) return;
        setLoading(true);
        setMessage('');

        try {
            const response = await api.put(`/users/${user?.id}`, {
                    name: formData.name,
                    phone: formData.phone,
                    address: formData.address,
                    ...(user?.role === 'FARMER' && {
                        profile: {
                            farmName: formData.farmName,
                            location: formData.location,
                            bio: formData.bio
                        }
                    })
            });

            if (response.ok) {
                setMessage('Profile updated successfully!');
                if (user && token) login({ ...user, name: formData.name }, token);
            } else {
                setMessage('Failed to update profile.');
            }
        } catch (error) {
            console.error(error);
            setMessage('Error updating profile.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto">
            <div className="bg-white shadow-sm border border-brand-dark/10 rounded-3xl overflow-hidden">
                <div className="px-6 sm:px-8 py-8 bg-brand-dark relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-brand-light/10 rounded-full blur-3xl -mr-24 -mt-24 pointer-events-none" />
                    <div className="relative z-10 flex items-center gap-5">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-brand-light text-brand-dark rounded-2xl flex items-center justify-center text-2xl sm:text-3xl font-display font-black shadow-lg shrink-0">
                            {formData.name ? formData.name[0].toUpperCase() : 'U'}
                        </div>
                        <div>
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/10 text-brand-light text-[10px] font-bold uppercase tracking-widest mb-1.5">
                                {user?.role || 'Account'} Profile
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-display font-black text-white tracking-tight">Account Settings</h2>
                            <p className="text-white/65 text-xs sm:text-sm font-medium mt-0.5">Manage your contact details, delivery address, and seller profile</p>
                        </div>
                    </div>
                </div>

                <div className="p-6 sm:p-8">
                    {message && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`mb-6 p-4 rounded-2xl flex items-center gap-3 font-bold text-xs border ${
                                message.includes('success')
                                    ? 'bg-brand-light/30 text-brand-dark border-brand-dark/15'
                                    : 'bg-brand-mars/10 text-brand-mars border-brand-mars/20'
                            }`}
                        >
                            <div className={`w-2 h-2 rounded-full ${message.includes('success') ? 'bg-brand-green' : 'bg-brand-mars'}`} />
                            {message}
                        </motion.div>
                    )}

                    {!profileReady && <div className="mb-5"><p role="status">{message ? 'Your profile is unavailable.' : 'Loading your profile…'}</p>{message && <button type="button" className="ws-secondary mt-3" onClick={() => {setMessage('');setProfileRevision(value => value+1);}}>Retry</button>}</div>}
                    <form onSubmit={handleSubmit} className="space-y-6"><fieldset disabled={!profileReady || loading} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Full Name</label>
                                <div className="relative group">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-dark/35 group-focus-within:text-brand-dark transition-colors" size={17} />
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full pl-11 pr-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none"
                                        placeholder="Full Name"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Email Address</label>
                                <div className="relative">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-dark/30" size={17} />
                                    <input
                                        type="email"
                                        value={formData.email}
                                        disabled
                                        className="w-full pl-11 pr-4 py-3.5 bg-gray-100 border border-brand-dark/8 rounded-xl text-sm font-semibold text-brand-dark/45 cursor-not-allowed"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Phone Number</label>
                            <div className="relative group">
                                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-dark/35 group-focus-within:text-brand-dark transition-colors" size={17} />
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="w-full pl-11 pr-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none"
                                    placeholder="+234..."
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Shipping Address</label>
                            <div className="relative group">
                                <MapPin className="absolute left-4 top-4 text-brand-dark/35 group-focus-within:text-brand-dark transition-colors" size={17} />
                                <textarea
                                    value={formData.address}
                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                    rows={3}
                                    className="w-full pl-11 pr-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none resize-none"
                                    placeholder="Enter your street address..."
                                />
                            </div>
                        </div>

                        {user?.role === 'FARMER' && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="pt-6 border-t border-brand-dark/10 space-y-5"
                            >
                                <h3 className="text-xs font-black text-brand-dark uppercase tracking-widest flex items-center gap-2">
                                    <span className="w-2 h-2 bg-brand-green rounded-full" />
                                    Farmer Storefront Identity
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Farm Name</label>
                                        <input
                                            type="text"
                                            value={formData.farmName}
                                            onChange={(e) => setFormData({ ...formData, farmName: e.target.value })}
                                            className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none"
                                            placeholder="Farm Name"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Farm Location</label>
                                        <input
                                            type="text"
                                            value={formData.location}
                                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                            className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none"
                                            placeholder="City, State"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Farm Story (Bio)</label>
                                    <textarea
                                        value={formData.bio}
                                        onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                                        rows={4}
                                        className="w-full px-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none resize-none"
                                        placeholder="Tell buyers about your farming story..."
                                    />
                                </div>
                            </motion.div>
                        )}

                        {user?.role === 'BUYER' && appStatus === 'NONE' && (
                            <div className="mt-6 p-6 bg-[#F3F6F3] rounded-2xl border border-brand-dark/12 flex flex-col sm:flex-row items-center gap-5">
                                <div className="w-14 h-14 bg-brand-dark rounded-2xl flex items-center justify-center text-brand-light shrink-0">
                                    <Sprout size={26} />
                                </div>
                                <div className="flex-1 text-center sm:text-left">
                                    <h4 className="text-base font-display font-black text-brand-dark">Ready to sell your harvest on Farmmerce?</h4>
                                    <p className="text-xs font-medium text-brand-dark/65 mt-0.5">Apply to become a verified partner supplier and list directly to buyers.</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowFarmerModal(true)}
                                    className="px-5 py-3 bg-brand-dark text-brand-light rounded-xl font-bold text-xs hover:bg-brand-green hover:text-white transition-all flex items-center gap-2 shrink-0 shadow-sm"
                                >
                                    Apply Now <ArrowRight size={14} />
                                </button>
                            </div>
                        )}

                        {appStatus === 'PENDING_FARMER' && (
                            <div className="mt-6 p-5 bg-brand-yellow/20 rounded-2xl border border-brand-yellow/40 flex items-center gap-4">
                                <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-brand-dark shadow-sm shrink-0">
                                    <Info size={18} />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-brand-dark">Supplier Application Under Review</p>
                                    <p className="text-xs font-medium text-brand-dark/65">Our team is reviewing your farm details. We will update your status shortly.</p>
                                </div>
                            </div>
                        )}

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-4 bg-brand-dark text-brand-light rounded-xl font-bold text-sm hover:bg-brand-green hover:text-white transition-all shadow-md flex items-center justify-center gap-2.5 disabled:opacity-50"
                            >
                                <Save size={17} />
                                {loading ? 'Saving Changes...' : 'Save Profile Settings'}
                            </button>
                        </div>
                    </fieldset></form>
                </div>
            </div>

            <FarmerApplicationModal
                isOpen={showFarmerModal}
                onClose={() => setShowFarmerModal(false)}
                userId={user?.id || 0}
                onSuccess={() => setAppStatus('PENDING_FARMER')}
            />
        </div>
    );
}
