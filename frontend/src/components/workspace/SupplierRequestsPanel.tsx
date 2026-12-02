import { useState } from 'react';
import { Sprout, MapPin, Clock, Check, X, Landmark, CreditCard, ShieldCheck, FileText, Plus } from 'lucide-react';
import SeedMark from '../SeedMark';
import FarmerApplicationModal from '../FarmerApplicationModal';
import { api } from '../../api';

export interface SupplierApplication {
    id: number;
    name: string;
    email: string;
    role: string;
    createdAt: string;
    status?: 'PENDING_FARMER' | 'APPROVED' | 'REJECTED';
    profile?: {
        farmName?: string;
        location?: string;
        bio?: string;
        bankName?: string;
        accountNumber?: string;
        applicationStatus?: string;
        crops?: string[];
        farmSize?: string;
    };
}

export default function SupplierRequestsPanel({
    sample,
    onApprove,
    onReject
}: {
    sample?: SupplierApplication[];
    onApprove?: (id: number) => void;
    onReject?: (id: number) => void;
}) {
    const [applications, setApplications] = useState<SupplierApplication[]>(sample || []);
    const [filter, setFilter] = useState<'ALL' | 'PENDING_FARMER' | 'APPROVED' | 'REJECTED'>('ALL');
    const [showApplicantModal, setShowApplicantModal] = useState(false);
    const [bannerMsg, setBannerMsg] = useState('');

    const handleDecision = async (app: SupplierApplication, decision: 'APPROVED' | 'REJECTED') => {
        if (!sample) {
            try {
                const endpoint =
                    decision === 'APPROVED'
                        ? `/admin/applications/${app.id}/approve`
                        : `/admin/applications/${app.id}/reject`;
                const res = await api.post(endpoint, {});
                if (!res.ok) {
                    const err = await res.json().catch(() => ({}));
                    setBannerMsg(err.error || 'Could not update application.');
                    return;
                }
            } catch {
                setBannerMsg('Network error updating application.');
                return;
            }
        }
        setApplications((prev) =>
            prev.map((item) =>
                item.id === app.id
                    ? {
                          ...item,
                          role: decision === 'APPROVED' ? 'FARMER' : item.role,
                          status: decision,
                          profile: { ...item.profile, applicationStatus: decision }
                      }
                    : item
            )
        );
        setBannerMsg(
            decision === 'APPROVED'
                ? `${app.name} (${app.profile?.farmName}) approved as a verified Farmmerce Supplier.`
                : `Application for ${app.name} marked as declined.`
        );
        if (decision === 'APPROVED') onApprove?.(app.id);
        else onReject?.(app.id);
    };

    const visible = applications.filter((a) => {
        const st = a.status || a.profile?.applicationStatus || 'PENDING_FARMER';
        return filter === 'ALL' ? true : st === filter;
    });

    const pendingCount = applications.filter(
        (a) => (a.status || a.profile?.applicationStatus || 'PENDING_FARMER') === 'PENDING_FARMER'
    ).length;

    return (
        <div className="space-y-8">
            {/* ── EDITORIAL HEADER ── */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#d8dfd0]">
                <div className="max-w-2xl">
                    <p className="brand-kicker inline-flex items-center gap-2 mb-2">
                        <SeedMark className="w-3.5 h-3.5 text-[#2a7a4c]" />
                        <span>Supplier onboarding &amp; vetting</span>
                    </p>
                    <h2
                        className="text-3xl sm:text-4xl text-[#173f32] tracking-tight leading-tight mb-2"
                        style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                    >
                        Supplier <em className="font-serif italic font-normal text-[#2a7a4c]">requests.</em>
                    </h2>
                    <p className="text-xs sm:text-sm text-[#5d6b5e] leading-relaxed">
                        Every public registration starts as a <code className="px-1.5 py-0.5 rounded bg-[#eaf0e0] text-[#173f32] font-semibold">BUYER</code>. To sell on Farmmerce, members submit a 3-step supplier request with their farm origin, cultivation story, and payout bank details for administrator review.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <button
                        type="button"
                        onClick={() => setShowApplicantModal(true)}
                        className="px-4 py-2.5 rounded-md bg-[#eaf0e0] hover:bg-[#173f32] text-[#173f32] hover:text-[#fffef9] border border-[#cdd8c1] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                        <Plus size={14} />
                        <span>Preview Buyer Application Form</span>
                    </button>
                </div>
            </div>

            {/* ── 3-STAGE WORKFLOW EXPLAINER STRIP ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                    {
                        step: '01',
                        title: 'Buyer submits 3-step farm dossier',
                        body: 'From Profile & Details, a member clicks “Apply Now” and provides their official farm name, location, crops cultivated, and settlement bank account.'
                    },
                    {
                        step: '02',
                        title: 'Admin verifies origin & bank payout',
                        body: 'Profile status changes to PENDING_FARMER. Administrators review the farm location, production story, and bank details in this queue.'
                    },
                    {
                        step: '03',
                        title: 'Role upgrades to FARMER + Traceability',
                        body: 'Approving atomically upgrades the account to FARMER, sends an onboarding notification, and unlocks Product Listings, Batch Traceability, and Settlements.'
                    }
                ].map((item) => (
                    <div
                        key={item.step}
                        className="bg-[#fffef9] border border-[#cdd8c1] rounded-lg p-4 flex items-start gap-3.5"
                    >
                        <span className="px-2 py-1 rounded bg-[#eaf0e0] text-[#173f32] font-bold text-xs border border-[#cdd8c1] shrink-0">
                            {item.step}
                        </span>
                        <div>
                            <h3 className="text-sm font-semibold text-[#173f32] mb-1">{item.title}</h3>
                            <p className="text-xs text-[#5d6b5e] leading-relaxed">{item.body}</p>
                        </div>
                    </div>
                ))}
            </div>

            {bannerMsg && (
                <div
                    role="status"
                    className="p-4 rounded-lg bg-[#eaf0e0] border border-[#799261] text-[#173f32] text-xs font-semibold flex items-center justify-between gap-3"
                >
                    <div className="flex items-center gap-2">
                        <ShieldCheck size={16} className="text-[#2a7a4c]" />
                        <span>{bannerMsg}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setBannerMsg('')}
                        aria-label="Dismiss status message"
                        className="p-1 hover:bg-[#173f32]/10 rounded cursor-pointer"
                    >
                        <X size={14} />
                    </button>
                </div>
            )}

            {/* ── FILTER BAR ── */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded bg-[#ceee73] text-[#173f32] text-xs font-bold">
                        {pendingCount} Pending Review
                    </span>
                    <span className="text-xs text-[#5d6b5e]">
                        · {applications.length} total applications in queue
                    </span>
                </div>

                <div className="flex bg-[#fffef9] p-1 rounded-md border border-[#cdd8c1] gap-1">
                    {(
                        [
                            ['ALL', 'All requests'],
                            ['PENDING_FARMER', 'Pending'],
                            ['APPROVED', 'Approved'],
                            ['REJECTED', 'Declined']
                        ] as const
                    ).map(([key, label]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setFilter(key)}
                            className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer ${
                                filter === key
                                    ? 'bg-[#173f32] text-[#fffef9]'
                                    : 'text-[#173f32] hover:bg-[#eaf0e0]'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {/* ── APPLICATION CARDS ── */}
            <div className="space-y-4">
                {visible.map((app) => {
                    const status = app.status || app.profile?.applicationStatus || 'PENDING_FARMER';
                    const isPending = status === 'PENDING_FARMER';
                    const isApproved = status === 'APPROVED';

                    return (
                        <article
                            key={app.id}
                            className={`bg-[#fffef9] rounded-lg border overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${
                                isApproved
                                    ? 'border-[#2a7a4c]'
                                    : status === 'REJECTED'
                                      ? 'border-[#d8dfd0] opacity-75'
                                      : 'border-[#cdd8c1]'
                            }`}
                        >
                            {/* Applicant Column */}
                            <div className="lg:col-span-4 p-6 bg-[#f5f3ec] border-b lg:border-b-0 lg:border-r border-[#d8dfd0] flex flex-col justify-between gap-5">
                                <div>
                                    <div className="flex items-start justify-between gap-3 mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-12 h-12 rounded-md bg-[#173f32] text-[#ceee73] flex items-center justify-center text-lg font-bold shrink-0">
                                                {app.name[0]}
                                            </div>
                                            <div>
                                                <h3
                                                    className="text-lg text-[#173f32] leading-snug"
                                                    style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                                                >
                                                    {app.name}
                                                </h3>
                                                <p className="text-xs text-[#5d6b5e]">{app.email}</p>
                                            </div>
                                        </div>
                                        <span
                                            className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                                                isApproved
                                                    ? 'bg-[#ceee73] text-[#173f32]'
                                                    : status === 'REJECTED'
                                                      ? 'bg-[#f8d7da] text-[#842029]'
                                                      : 'bg-[#173f32] text-[#fffef9]'
                                            }`}
                                        >
                                            {isApproved ? 'Approved Farmer' : status === 'REJECTED' ? 'Declined' : 'Pending Review'}
                                        </span>
                                    </div>

                                    <div className="space-y-2 text-xs text-[#173f32]">
                                        <div className="flex items-center gap-2">
                                            <MapPin size={14} className="text-[#2a7a4c] shrink-0" />
                                            <span className="font-semibold">
                                                {app.profile?.location || 'Location not specified'}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-[#5d6b5e]">
                                            <Clock size={14} className="shrink-0" />
                                            <span>Submitted {new Date(app.createdAt).toLocaleDateString('en-NG', { dateStyle: 'medium' })}</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-[#5d6b5e]">
                                            <FileText size={14} className="shrink-0" />
                                            <span>Current role: <strong className="text-[#173f32]">{app.role}</strong></span>
                                        </div>
                                    </div>
                                </div>

                                {app.profile?.crops && app.profile.crops.length > 0 && (
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#51634a] mb-1.5">
                                            Declared Harvest Categories
                                        </p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {app.profile.crops.map((crop) => (
                                                <span
                                                    key={crop}
                                                    className="px-2.5 py-1 rounded bg-[#eaf0e0] border border-[#cdd8c1] text-[11px] font-semibold text-[#173f32]"
                                                >
                                                    {crop}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Farm Dossier & Settlement Column */}
                            <div className="lg:col-span-8 p-6 flex flex-col justify-between gap-6">
                                <div className="space-y-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <Sprout size={16} className="text-[#2a7a4c]" />
                                            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#51634a]">
                                                Declared Farm Dossier
                                            </span>
                                        </div>
                                        {app.profile?.farmSize && (
                                            <span className="text-xs font-semibold text-[#51634a] bg-[#eaf0e0] px-2.5 py-0.5 rounded border border-[#cdd8c1]">
                                                Acreage / Scale: {app.profile.farmSize}
                                            </span>
                                        )}
                                    </div>

                                    <div className="p-4 rounded-md bg-[#f5f3ec] border border-[#d8dfd0]">
                                        <h4
                                            className="text-xl text-[#173f32] mb-1.5"
                                            style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                                        >
                                            {app.profile?.farmName || 'Unnamed Farm Operation'}
                                        </h4>
                                        <p className="text-xs text-[#5d6b5e] leading-relaxed">
                                            {app.profile?.bio || 'No production story provided.'}
                                        </p>
                                    </div>

                                    {/* Settlement Bank Details */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="p-3.5 rounded-md bg-[#f5f3ec] border border-[#d8dfd0] flex items-center gap-3">
                                            <div className="w-9 h-9 rounded bg-[#eaf0e0] border border-[#cdd8c1] flex items-center justify-center text-[#173f32] shrink-0">
                                                <Landmark size={16} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#51634a]">
                                                    Settlement Bank
                                                </p>
                                                <p className="text-xs font-semibold text-[#173f32]">
                                                    {app.profile?.bankName || 'Not provided'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="p-3.5 rounded-md bg-[#f5f3ec] border border-[#d8dfd0] flex items-center gap-3">
                                            <div className="w-9 h-9 rounded bg-[#eaf0e0] border border-[#cdd8c1] flex items-center justify-center text-[#173f32] shrink-0">
                                                <CreditCard size={16} />
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#51634a]">
                                                    Payout Account Number
                                                </p>
                                                <p className="text-xs font-mono font-semibold text-[#173f32]">
                                                    {app.profile?.accountNumber || 'Not provided'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Decision Footer */}
                                <div className="pt-4 border-t border-[#e4eadb] flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-[11px] text-[#5d6b5e]">
                                        {isPending
                                            ? 'Approving grants immediate access to Product Listings and Batch Traceability.'
                                            : isApproved
                                              ? 'Approved — supplier workspace and batch QR tools are active for this account.'
                                              : 'Declined — account remains a standard buyer profile.'}
                                    </p>

                                    {isPending ? (
                                        <div className="flex items-center gap-2.5">
                                            <button
                                                type="button"
                                                onClick={() => handleDecision(app, 'REJECTED')}
                                                className="px-4 py-2.5 rounded border border-[#cdd8c1] bg-[#f5f3ec] hover:bg-[#f8d7da] text-[#173f32] hover:text-[#842029] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                                            >
                                                <X size={14} />
                                                <span>Decline</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDecision(app, 'APPROVED')}
                                                className="px-5 py-2.5 rounded bg-[#173f32] hover:bg-[#2a7a4c] text-[#fffef9] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                                            >
                                                <Check size={14} />
                                                <span>Approve Partner</span>
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setApplications((prev) =>
                                                    prev.map((item) =>
                                                        item.id === app.id
                                                            ? {
                                                                  ...item,
                                                                  role: 'BUYER',
                                                                  status: 'PENDING_FARMER',
                                                                  profile: {
                                                                      ...item.profile,
                                                                      applicationStatus: 'PENDING_FARMER'
                                                                  }
                                                              }
                                                            : item
                                                    )
                                                )
                                            }
                                            className="px-3.5 py-2 rounded border border-[#cdd8c1] bg-[#f5f3ec] hover:bg-[#eaf0e0] text-xs font-semibold text-[#173f32] cursor-pointer"
                                        >
                                            Reset to Pending
                                        </button>
                                    )}
                                </div>
                            </div>
                        </article>
                    );
                })}
            </div>

            <FarmerApplicationModal
                isOpen={showApplicantModal}
                onClose={() => setShowApplicantModal(false)}
                userId={101}
                onSuccess={() => {
                    setShowApplicantModal(false);
                    setBannerMsg('Sample buyer application submitted to the Supplier Requests queue.');
                }}
            />
        </div>
    );
}
