import { ArrowUpRight, MessageCircle, ShieldCheck, ThermometerSnowflake, Truck } from 'lucide-react';
import Logo from '../components/Logo';

export default function ComingSoon() {
  const whatsappUrl =
    'https://wa.me/2347068735621?text=Hello%20Farmmerce%2C%20I%20would%20like%20early%20access%20for%20our%20kitchen%20or%20household%20box.';

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#193f32] flex flex-col justify-between">
      {/* Top Brand Header */}
      <header className="w-full max-w-6xl mx-auto px-6 sm:px-10 pt-7 pb-4 flex items-center justify-between">
        <div className="inline-flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#193f32] flex items-center justify-center shadow-sm ring-1 ring-[#193f32]/10 p-2">
            <Logo variant="light" type="mark" className="w-full h-full" />
          </span>
          <Logo variant="dark" className="h-7 sm:h-8 w-auto" />
        </div>
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#e7eddb] border border-[#193f32]/15 text-xs font-bold tracking-wide text-[#193f32]">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
          Launching Soon
        </span>
      </header>

      {/* Main Editorial Split Showcase */}
      <main className="w-full max-w-6xl mx-auto px-6 sm:px-10 py-8 sm:py-12">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#193f32]/5 border border-[#193f32]/10 text-[11px] font-bold uppercase tracking-[0.14em] text-[#193f32]">
              Direct Farm-to-Kitchen Cold-Chain
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-[#193f32] leading-[1.06]">
              Farm-fresh produce,{' '}
              <span className="italic font-serif font-normal text-[#2b634f]">
                chilled to your door.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#193f32]/75 leading-relaxed max-w-xl">
              We are putting the finishing touches on our storefront for commercial kitchens,
              corporate office drops, and household boxes — weighed on calibrated digital scales,
              packed in reusable crates, and delivered at 4°C.
            </p>

            {/* 2 Compact Trust Pillars */}
            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <div className="p-4 rounded-2xl bg-[#fffef9] border border-[#dce1d5] shadow-2xs flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#e7eddb] text-[#193f32] flex items-center justify-center shrink-0">
                  <Truck className="w-4.5 h-4.5" />
                </span>
                <div>
                  <p className="font-bold text-sm text-[#193f32]">5:30 AM &amp; Curated Drops</p>
                  <p className="text-xs text-[#193f32]/65 mt-0.5 leading-snug">
                    Reliable scheduled windows for kitchens, offices &amp; homes
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#fffef9] border border-[#dce1d5] shadow-2xs flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-[#e7eddb] text-[#193f32] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4.5 h-4.5" />
                </span>
                <div>
                  <p className="font-bold text-sm text-[#193f32]">Digital Scale &amp; Crates</p>
                  <p className="text-xs text-[#193f32]/65 mt-0.5 leading-snug">
                    Exact weights, crate traceability &amp; zero rotten bottoms
                  </p>
                </div>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#193f32] text-[#d4ffa6] font-bold text-sm shadow-sm hover:bg-[#235443] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Request Early Access</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
              <span className="text-xs font-medium text-[#193f32]/60">
                B2B kitchens · Corporate offices · Households
              </span>
            </div>
          </div>

          {/* Right Branded Visual Card */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl bg-[#193f32] p-5 sm:p-6 text-[#FAF8F5] shadow-xl overflow-hidden border border-[#193f32]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.07]"
                style={{
                  backgroundImage: 'url(/seed-pattern.svg)',
                  backgroundSize: '180px',
                }}
              />

              {/* Top Card Bar */}
              <div className="relative z-10 flex items-center justify-between mb-4">
                <div className="inline-flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-[#235443] p-1.5 flex items-center justify-center ring-1 ring-white/15">
                    <Logo variant="light" type="mark" className="w-full h-full" />
                  </span>
                  <span className="text-xs font-bold tracking-wider uppercase text-[#d4ffa6]">
                    Cold-Chain Standard
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-[#FAF8F5] backdrop-blur-xs">
                  <ThermometerSnowflake className="w-3.5 h-3.5 text-[#d4ffa6]" />
                  4°C Active Hold
                </span>
              </div>

              {/* Real Harvest Photo */}
              <div className="relative z-10 overflow-hidden rounded-2xl border border-white/10 bg-black/20">
                <img
                  src="/bundles/big-family-bulk-harvest.png"
                  alt="Farmmerce fresh produce and pantry harvest"
                  className="w-full h-64 sm:h-72 object-cover"
                />
              </div>

              {/* Bottom 3-Column Metrics Strip */}
              <div className="relative z-10 grid grid-cols-3 gap-2.5 mt-4">
                <div className="rounded-xl bg-white/[0.07] border border-white/10 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[#b2c1ad]">Grade</div>
                  <div className="text-sm font-bold text-white mt-0.5">Sorted A/B</div>
                </div>
                <div className="rounded-xl bg-white/[0.07] border border-white/10 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[#b2c1ad]">Weighing</div>
                  <div className="text-sm font-bold text-white mt-0.5">Digital Scale</div>
                </div>
                <div className="rounded-xl bg-white/[0.07] border border-white/10 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-[#b2c1ad]">Delivery</div>
                  <div className="text-sm font-bold text-[#d4ffa6] mt-0.5">4°C Chilled</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-6xl mx-auto px-6 sm:px-10 py-6 border-t border-[#193f32]/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#193f32]/55">
        <span>Farmmerce — Direct Farm-to-Kitchen Produce &amp; Cold-Chain Distribution</span>
        <span className="font-semibold text-[#193f32]/75">farmmerce.ng</span>
      </footer>
    </div>
  );
}
