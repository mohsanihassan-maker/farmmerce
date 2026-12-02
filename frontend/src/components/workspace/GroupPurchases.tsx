import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Users, ArrowUpRight, Share2, Check, Clock, Sparkles, Plus } from 'lucide-react';
import { useWorkspaceData, date, money, statusName } from './data';
import { DataState } from './Overview';
import SeedMark from '../SeedMark';
import { API_URL } from '../../config';

export interface Purchase {
    joinedAt: string;
    group: {
        id: number;
        status: string;
        expiresAt: string;
        _count: { members: number };
        deal: {
            id?: number;
            title: string;
            description?: string;
            minParticipants: number;
            discountPrice: string | number;
            originalPrice?: string | number;
            imageUrl?: string;
            unit?: string;
            farmerName?: string;
            active: boolean;
        };
    };
}

export default function GroupPurchases({ sample }: { sample?: Purchase[] }) {
    const state = useWorkspaceData<Purchase[]>('/workspace/group-purchases', sample);
    const [openDeals, setOpenDeals] = useState<any[]>([]);
    const [joinedIds, setJoinedIds] = useState<number[]>([]);
    const [copiedId, setCopiedId] = useState<number | null>(null);

    useEffect(() => {
        fetch(`${API_URL}/group-deals`)
            .then((r) => (r.ok ? r.json() : []))
            .then((data) => {
                if (Array.isArray(data)) setOpenDeals(data);
            })
            .catch(() => {});
    }, []);

    const handleCopyInvite = (groupId: number, title: string) => {
        const url = `${window.location.origin}/market?group=${groupId}`;
        if (navigator.clipboard) {
            navigator.clipboard.writeText(`Join our Farmmerce shared harvest for "${title}": ${url}`);
        }
        setCopiedId(groupId);
        setTimeout(() => setCopiedId((curr) => (curr === groupId ? null : curr)), 1800);
    };

    const handleJoinCircle = (dealId: number) => {
        if (!joinedIds.includes(dealId)) {
            setJoinedIds((prev) => [...prev, dealId]);
        }
    };

    return (
        <div className="space-y-8">
            {/* ── EDITORIAL HEADER ── */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#d8dfd0]">
                <div className="max-w-2xl">
                    <p className="brand-kicker inline-flex items-center gap-2 mb-2">
                        <SeedMark className="w-3.5 h-3.5 text-[#2a7a4c]" />
                        <span>Shared harvest circles</span>
                    </p>
                    <h2
                        className="text-3xl sm:text-4xl text-[#173f32] tracking-tight leading-tight mb-2"
                        style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                    >
                        Neighbour <em className="font-serif italic font-normal text-[#2a7a4c]">group buys.</em>
                    </h2>
                    <p className="text-xs sm:text-sm text-[#5d6b5e] leading-relaxed">
                        Pool orders with neighbours and nearby households to split wholesale 50kg sacks, full cold-chain crates, and farm-gate jerrycans at 20–30% below open-market retail.
                    </p>
                </div>
                <Link className="ws-secondary self-start lg:self-auto" to="/market">
                    <span>Explore marketplace</span>
                    <ArrowUpRight size={16} />
                </Link>
            </div>

            {/* ── 3-STEP HOW SHARED HARVESTS WORK STRIP ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                    {
                        step: '01',
                        title: 'Join or open a harvest circle',
                        body: 'Pick a bulk farm lot — a 50kg rice sack, tomato crate, or 25L palm oil keg — and claim your household share.'
                    },
                    {
                        step: '02',
                        title: 'Reach the neighbour threshold',
                        body: 'Share the invite link on WhatsApp. Each circle needs 4 to 5 households before the countdown closes.'
                    },
                    {
                        step: '03',
                        title: 'Wholesale price unlocks for all',
                        body: 'Once full, Farmmerce portions, seals, and dispatches each participant’s share separately.'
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

            <DataState {...state} />

            {/* ── SECTION 1: YOUR JOINED GROUP CIRCLES ── */}
            {state.data && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#51634a]">
                                Your active &amp; unlocked circles ({state.data.length})
                            </p>
                            <p className="text-xs text-[#5d6b5e]">
                                Track member progress and share invitations to unlock wholesale pricing faster.
                            </p>
                        </div>
                    </div>

                    {state.data.length ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {state.data.map(({ group }) => {
                                const expired = new Date(group.expiresAt).getTime() <= Date.now();
                                const isUnlocked = group.status === 'SUCCESS' || group._count.members >= group.deal.minParticipants;
                                const pct = Math.min(
                                    100,
                                    Math.round((group._count.members / Math.max(1, group.deal.minParticipants)) * 100)
                                );
                                const discountNum = Number(group.deal.discountPrice);
                                const originalNum = Number(group.deal.originalPrice || Math.round(discountNum * 1.28));
                                const savings = Math.max(0, originalNum - discountNum);
                                const spotsLeft = Math.max(0, group.deal.minParticipants - group._count.members);

                                return (
                                    <article
                                        key={group.id}
                                        className={`bg-[#fffef9] border rounded-lg overflow-hidden flex flex-col justify-between transition-colors ${
                                            isUnlocked ? 'border-[#2a7a4c]' : 'border-[#cdd8c1]'
                                        }`}
                                    >
                                        <div>
                                            {/* Card Top Strip */}
                                            <div className="p-5 bg-[#f5f3ec] border-b border-[#d8dfd0] flex items-start justify-between gap-4">
                                                <div className="flex items-center gap-3.5">
                                                    {group.deal.imageUrl ? (
                                                        <img
                                                            src={group.deal.imageUrl}
                                                            alt={group.deal.title}
                                                            className="w-14 h-14 rounded-md object-cover border border-[#cdd8c1] shrink-0 bg-[#eaf0e0]"
                                                        />
                                                    ) : (
                                                        <div className="w-12 h-12 rounded-md bg-[#eaf0e0] border border-[#cdd8c1] flex items-center justify-center text-[#173f32] shrink-0">
                                                            <Users size={20} />
                                                        </div>
                                                    )}
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2 mb-1">
                                                            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#51634a]">
                                                                Circle #{group.id}
                                                            </span>
                                                            {group.deal.farmerName && (
                                                                <span className="text-[10px] text-[#5d6b5e]">
                                                                    · {group.deal.farmerName}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <h3
                                                            className="text-lg text-[#173f32] leading-snug"
                                                            style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                                                        >
                                                            {group.deal.title}
                                                        </h3>
                                                    </div>
                                                </div>

                                                <span
                                                    className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                                                        isUnlocked
                                                            ? 'bg-[#ceee73] text-[#173f32]'
                                                            : !group.deal.active || expired
                                                              ? 'bg-[#e5e9df] text-[#5d6b5e]'
                                                              : 'bg-[#173f32] text-[#fffef9]'
                                                    }`}
                                                >
                                                    {isUnlocked
                                                        ? 'Unlocked'
                                                        : !group.deal.active
                                                          ? 'Offer closed'
                                                          : expired
                                                            ? 'Deadline passed'
                                                            : statusName(group.status)}
                                                </span>
                                            </div>

                                            {/* Card Body */}
                                            <div className="p-5 space-y-4">
                                                {group.deal.description && (
                                                    <p className="text-xs text-[#5d6b5e] leading-relaxed">
                                                        {group.deal.description}
                                                    </p>
                                                )}

                                                {/* Progress Bar & Member Count */}
                                                <div className="bg-[#f5f3ec] p-3.5 rounded-md border border-[#d8dfd0]">
                                                    <div className="flex items-center justify-between text-xs mb-2">
                                                        <span className="font-semibold text-[#173f32] flex items-center gap-1.5">
                                                            <Users size={14} className="text-[#2a7a4c]" />
                                                            <strong>
                                                                {group._count.members} of {group.deal.minParticipants}
                                                            </strong>{' '}
                                                            households joined
                                                        </span>
                                                        <span className="text-[11px] font-semibold text-[#2a7a4c]">
                                                            {isUnlocked
                                                                ? 'Wholesale target reached!'
                                                                : `${spotsLeft} more spot${spotsLeft === 1 ? '' : 's'} to unlock`}
                                                        </span>
                                                    </div>
                                                    <div
                                                        className="h-2.5 w-full bg-[#dce4d2] rounded-full overflow-hidden"
                                                        role="progressbar"
                                                        aria-label="Group participants"
                                                        aria-valuenow={group._count.members}
                                                        aria-valuemin={0}
                                                        aria-valuemax={Math.max(group.deal.minParticipants, group._count.members)}
                                                    >
                                                        <div
                                                            className={`h-full rounded-full transition-all duration-500 ${
                                                                isUnlocked ? 'bg-[#2a7a4c]' : 'bg-[#173f32]'
                                                            }`}
                                                            style={{ width: `${pct}%` }}
                                                        />
                                                    </div>
                                                    <div className="flex items-center justify-between mt-2 text-[11px] text-[#5d6b5e]">
                                                        <span className="inline-flex items-center gap-1">
                                                            <Clock size={12} />
                                                            Deadline: {date(group.expiresAt)}
                                                        </span>
                                                        <span>{pct}% complete</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Card Footer */}
                                        <div className="px-5 py-4 border-t border-[#e4eadb] bg-[#fffef9] flex flex-wrap items-center justify-between gap-3">
                                            <div>
                                                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#51634a]">
                                                    Your share price {group.deal.unit ? `(${group.deal.unit})` : ''}
                                                </p>
                                                <div className="flex items-baseline gap-2">
                                                    <span
                                                        className="text-2xl text-[#173f32]"
                                                        style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                                                    >
                                                        {money(discountNum)}
                                                    </span>
                                                    {savings > 0 && (
                                                        <>
                                                            <span className="text-xs text-[#879484] line-through">
                                                                {money(originalNum)}
                                                            </span>
                                                            <span className="text-[11px] font-semibold text-[#2a7a4c]">
                                                                Save {money(savings)}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => handleCopyInvite(group.id, group.deal.title)}
                                                className="px-4 py-2.5 rounded bg-[#eaf0e0] hover:bg-[#173f32] text-[#173f32] hover:text-[#fffef9] border border-[#cdd8c1] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                                            >
                                                {copiedId === group.id ? (
                                                    <>
                                                        <Check size={14} />
                                                        <span>Invite link copied</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Share2 size={14} />
                                                        <span>Invite neighbours</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="ws-empty ws-panel">
                            <Users size={32} />
                            <h3>A good market is better shared.</h3>
                            <p>You haven’t joined a group yet. Choose one of the live harvest circles below to get started.</p>
                        </div>
                    )}
                </div>
            )}

            {/* ── SECTION 2: LIVE OPEN HARVEST CIRCLES TO JOIN ── */}
            {openDeals.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-[#d8dfd0]">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#51634a] flex items-center gap-1.5">
                                <Sparkles size={13} className="text-[#2a7a4c]" />
                                <span>Live farm-gate pools open for neighbours</span>
                            </p>
                            <h3
                                className="text-2xl text-[#173f32] mt-0.5"
                                style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                            >
                                Open harvest circles you can join today
                            </h3>
                        </div>
                        <p className="text-xs text-[#5d6b5e]">
                            No upfront charge until the circle reaches its minimum household count.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {openDeals.map((deal) => {
                            const activeGroup = deal.groups?.[0];
                            const baseMembers = activeGroup?.members?.length || 0;
                            const hasJoined = joinedIds.includes(deal.id);
                            const memberCount = Math.min(
                                deal.minParticipants,
                                baseMembers + (hasJoined ? 1 : 0)
                            );
                            const pct = Math.min(100, Math.round((memberCount / deal.minParticipants) * 100));
                            const isUnlocked = memberCount >= deal.minParticipants || activeGroup?.status === 'SUCCESS';
                            const savings = Number(deal.originalPrice) - Number(deal.discountPrice);

                            return (
                                <article
                                    key={deal.id}
                                    className="bg-[#fffef9] border border-[#cdd8c1] rounded-lg overflow-hidden flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="relative h-44 bg-[#eaf0e0] overflow-hidden border-b border-[#cdd8c1]">
                                            <img
                                                src={deal.imageUrl || '/harvest_standard_bundle_1775397565651.png'}
                                                alt={deal.title}
                                                className="w-full h-full object-cover"
                                            />
                                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-[#fffef9]/95 text-[#173f32] border border-[#cdd8c1]">
                                                {deal.product?.unit || 'Household share'}
                                            </span>
                                            <span className="absolute top-3 right-3 px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-[#ceee73] text-[#173f32]">
                                                Save {money(savings)}
                                            </span>
                                        </div>

                                        <div className="p-5 space-y-3">
                                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#51634a]">
                                                {deal.product?.farmer?.name || 'Farmmerce Direct Co-op'}
                                            </p>
                                            <h4
                                                className="text-xl text-[#173f32] leading-snug"
                                                style={{ fontFamily: 'var(--font-display)', fontWeight: 500 }}
                                            >
                                                {deal.title}
                                            </h4>
                                            <p className="text-xs text-[#5d6b5e] leading-relaxed">
                                                {deal.description}
                                            </p>

                                            <div className="pt-2">
                                                <div className="flex items-center justify-between text-xs mb-1.5">
                                                    <span className="font-semibold text-[#173f32]">
                                                        {memberCount}/{deal.minParticipants} joined
                                                    </span>
                                                    <span className="text-[11px] font-semibold text-[#2a7a4c]">
                                                        {isUnlocked
                                                            ? 'Pool Unlocked'
                                                            : `${deal.minParticipants - memberCount} left`}
                                                    </span>
                                                </div>
                                                <div className="h-2 w-full bg-[#e4eadb] rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-500 ${
                                                            isUnlocked ? 'bg-[#2a7a4c]' : 'bg-[#173f32]'
                                                        }`}
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-5 pt-4 border-t border-[#e4eadb] bg-[#f5f3ec] flex items-center justify-between gap-3">
                                        <div>
                                            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#51634a]">
                                                Group price
                                            </span>
                                            <div className="flex items-baseline gap-2">
                                                <strong
                                                    className="text-2xl text-[#173f32] font-medium"
                                                    style={{ fontFamily: 'var(--font-display)' }}
                                                >
                                                    {money(deal.discountPrice)}
                                                </strong>
                                                <span className="text-xs text-[#879484] line-through">
                                                    {money(deal.originalPrice)}
                                                </span>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => handleJoinCircle(deal.id)}
                                            className={`px-4 py-2.5 rounded text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                                hasJoined || isUnlocked
                                                    ? 'bg-[#2a7a4c] text-[#fffef9]'
                                                    : 'bg-[#173f32] text-[#fffef9] hover:bg-[#2a7a4c]'
                                            }`}
                                        >
                                            {hasJoined ? (
                                                <>
                                                    <Check size={14} />
                                                    <span>Joined Circle</span>
                                                </>
                                            ) : isUnlocked ? (
                                                <>
                                                    <Check size={14} />
                                                    <span>Unlocked</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Plus size={14} />
                                                    <span>Join Circle</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
