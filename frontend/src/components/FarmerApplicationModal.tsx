import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sprout, MapPin, Building, Info, ArrowRight, CheckCircle2, Landmark, CreditCard } from 'lucide-react';
import { api } from '../api';

interface FarmerApplicationModalProps {
    isOpen: boolean;
    onClose: () => void;
    userId: number;
    onSuccess: () => void;
}

export default function FarmerApplicationModal({ isOpen, onClose, userId, onSuccess }: FarmerApplicationModalProps) {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        farmName: '',
        location: '',
        bio: '',
        bankName: '',
        accountNumber: ''
    });

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const response = await api.post(`/users/${userId}/apply-farmer`, formData);

            if (response.ok) {
                setStep(4); // Success step
                setTimeout(() => {
                    onSuccess();
                    onClose();
                }, 3000);
            } else {
                alert('Something went wrong. Please try again.');
            }
        } catch (error) {
            console.error(error);
            alert('Error submitting application.');
        } finally {
            setLoading(false);
        }
    };

    const nextStep = () => setStep(prev => prev + 1);
    const prevStep = () => setStep(prev => prev - 1);

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-brand-dark/70 backdrop-blur-sm">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 12 }}
                    className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-brand-dark/10 overflow-hidden relative"
                >
                    {/* Header */}
                    <div className="bg-brand-dark px-6 sm:px-8 py-7 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-brand-light/10 rounded-full blur-2xl -mr-16 -mt-16 pointer-events-none" />
                        <button
                            onClick={onClose}
                            aria-label="Close application modal"
                            className="absolute top-5 right-5 p-2 rounded-xl bg-white/10 text-white/70 hover:text-white hover:bg-white/20 transition-colors z-20"
                        >
                            <X size={20} />
                        </button>

                        <div className="relative z-10 flex items-center gap-4">
                            <div className="w-12 h-12 bg-brand-light rounded-2xl flex items-center justify-center text-brand-dark shrink-0">
                                <Sprout size={24} />
                            </div>
                            <div>
                                <h2 className="text-xl sm:text-2xl font-display font-black text-white tracking-tight">Supplier Onboarding</h2>
                                <p className="text-brand-light/80 text-xs font-bold uppercase tracking-widest mt-0.5">
                                    Partner Application {step <= 3 ? `• Step ${step} of 3` : '• Complete'}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-1.5 bg-[#F3F6F3] w-full flex">
                        {[1, 2, 3].map((s) => (
                            <div
                                key={s}
                                className={`h-full transition-all duration-300 ${step >= s ? 'bg-brand-green w-1/3' : 'w-0'}`}
                            />
                        ))}
                    </div>

                    <div className="p-6 sm:p-8">
                        {step === 1 && (
                            <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                                <div>
                                    <h3 className="text-lg font-display font-black text-brand-dark">Farm Identity</h3>
                                    <p className="text-xs text-brand-dark/60 font-medium mt-0.5">Tell us about your farm or agricultural supply operation.</p>
                                </div>

                                <div className="space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Official Farm Name</label>
                                        <div className="relative group">
                                            <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-dark/35 group-focus-within:text-brand-dark transition-colors" size={17} />
                                            <input
                                                type="text"
                                                value={formData.farmName}
                                                onChange={(e) => setFormData({ ...formData, farmName: e.target.value })}
                                                className="w-full pl-11 pr-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none"
                                                placeholder="Green Acres Farm"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Primary Location</label>
                                        <div className="relative group">
                                            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-dark/35 group-focus-within:text-brand-dark transition-colors" size={17} />
                                            <input
                                                type="text"
                                                value={formData.location}
                                                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                                className="w-full pl-11 pr-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none"
                                                placeholder="City, State"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {step === 2 && (
                            <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                                <div>
                                    <h3 className="text-lg font-display font-black text-brand-dark">Your Production Story</h3>
                                    <p className="text-xs text-brand-dark/60 font-medium mt-0.5">Tell buyers what you cultivate and how you maintain quality.</p>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Farm Bio & Crops</label>
                                    <div className="relative group">
                                        <Info className="absolute left-4 top-4 text-brand-dark/35 group-focus-within:text-brand-dark transition-colors" size={17} />
                                        <textarea
                                            rows={5}
                                            value={formData.bio}
                                            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                                            className="w-full pl-11 pr-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none resize-none"
                                            placeholder="We specialize in organic leafy greens and sustainable practices..."
                                        />
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {step === 3 && (
                            <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="space-y-5">
                                <div>
                                    <h3 className="text-lg font-display font-black text-brand-dark">Payout Settlement Details</h3>
                                    <p className="text-xs text-brand-dark/60 font-medium mt-0.5">Where should we remit your marketplace earnings?</p>
                                </div>
                                <div className="space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Bank Name</label>
                                        <div className="relative group">
                                            <Landmark className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-dark/35 group-focus-within:text-brand-dark transition-colors" size={17} />
                                            <input
                                                type="text"
                                                value={formData.bankName}
                                                onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                                                className="w-full pl-11 pr-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none"
                                                placeholder="e.g. Access Bank"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[11px] font-bold text-brand-dark/60 uppercase tracking-wider">Account Number</label>
                                        <div className="relative group">
                                            <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-dark/35 group-focus-within:text-brand-dark transition-colors" size={17} />
                                            <input
                                                type="text"
                                                value={formData.accountNumber}
                                                onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                                                className="w-full pl-11 pr-4 py-3.5 bg-[#FAF8F5] border border-brand-dark/15 focus:border-brand-dark focus:bg-white rounded-xl text-sm font-semibold text-brand-dark transition-all outline-none"
                                                placeholder="0123456789"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {step === 4 && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="text-center py-8 space-y-4"
                            >
                                <div className="w-16 h-16 bg-brand-light/40 rounded-2xl flex items-center justify-center mx-auto text-brand-dark">
                                    <CheckCircle2 size={36} />
                                </div>
                                <div className="space-y-1.5">
                                    <h3 className="text-2xl font-display font-black text-brand-dark">Application Submitted!</h3>
                                    <p className="text-xs sm:text-sm font-medium text-brand-dark/60 max-w-xs mx-auto leading-relaxed">
                                        Your request has been sent to our supplier specialists. We will review your profile and update your status shortly.
                                    </p>
                                </div>
                            </motion.div>
                        )}

                        {/* Navigation Buttons */}
                        {step < 4 && (
                            <div className="flex items-center gap-3 mt-8 pt-5 border-t border-brand-dark/10">
                                {step > 1 && (
                                    <button
                                        onClick={prevStep}
                                        className="px-5 py-3.5 bg-[#FAF8F5] border border-brand-dark/12 text-brand-dark/70 rounded-xl text-xs font-bold hover:bg-gray-100 transition-all"
                                    >
                                        Back
                                    </button>
                                )}
                                <button
                                    onClick={step === 3 ? handleSubmit : nextStep}
                                    disabled={loading || (step === 1 && (!formData.farmName || !formData.location)) || (step === 3 && (!formData.bankName || !formData.accountNumber))}
                                    className="flex-1 py-3.5 bg-brand-dark text-brand-light rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-brand-green hover:text-white transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {loading ? 'Submitting...' : step === 3 ? 'Submit Application' : 'Continue'}
                                    <ArrowRight size={15} />
                                </button>
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
