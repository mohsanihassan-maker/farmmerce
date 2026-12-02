import React from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import MarketplaceShowcase from '../components/MarketplaceShowcase';
import GroupBuyingSection from '../components/GroupBuyingSection';
import FoodBundleSelector from '../components/FoodBundleSelector';
import Features from '../components/Features';
import Footer from '../components/Footer';

const LandingPage = () => {
    return (
        <div className="min-h-screen bg-[#FAF8F5] text-brand-dark">
            <a href="#main-content" className="skip-link">
                Skip to main content
            </a>
            <Navbar />
            <main id="main-content">
                {/* Hero — compact, search-first */}
                <Hero />

                {/* ── PRODUCTS — immediately visible after hero ── */}
                <MarketplaceShowcase />

                {/* ── GROUP DEALS ── */}
                <GroupBuyingSection />

                {/* ── MEAL BUNDLES ── */}
                <section id="bundles" className="py-16 sm:py-20 bg-[#F3F6F3]/80 border-y border-brand-dark/[0.06]">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <FoodBundleSelector isCompact />
                    </div>
                </section>

                {/* ── WHY FARMMERCE ── */}
                <Features />
            </main>
            <Footer />
        </div>
    );
};

export default LandingPage;
