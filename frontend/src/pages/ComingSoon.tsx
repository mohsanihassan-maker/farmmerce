import { Sprout, MessageCircle, Mail, ShieldCheck, Truck } from 'lucide-react';

export default function ComingSoon() {
  const whatsappUrl =
    'https://wa.me/2347068735621?text=Hello%20Farmmerce%2C%20I%20would%20like%20early%20access%20for%20our%20kitchen%20or%20household%20box.';

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-brand-dark flex flex-col justify-between p-6 sm:p-10">
      {/* Top Brand Bar */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="inline-flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl bg-brand-dark text-brand-light flex items-center justify-center shadow-sm">
            <Sprout className="w-5 h-5" />
          </span>
          <div>
            <span className="block font-extrabold text-lg tracking-tight text-brand-dark leading-none">
              Farmmerce
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-widest text-brand-dark/55 mt-0.5">
              Jos · Kano · Osun → Lagos
            </span>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-dark/5 border border-brand-dark/10 text-xs font-semibold text-brand-dark">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          Launching Soon
        </span>
      </header>

      {/* Main Hero Card */}
      <main className="max-w-3xl w-full mx-auto my-12">
        <div className="bg-white rounded-3xl border border-brand-dark/10 shadow-sm p-8 sm:p-12">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-800 mb-3">
            Direct Farm-to-Kitchen Cold-Chain
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-brand-dark leading-[1.1] mb-5">
            Fresh from Jos, Kano &amp; Osun. Launching soon in Lagos.
          </h1>
          <p className="text-base sm:text-lg text-brand-dark/70 leading-relaxed mb-8 max-w-2xl">
            We are putting the finishing touches on our Lagos storefront for commercial kitchens,
            Friday corporate office drops, and Saturday estate boxes — weighed on digital scales,
            packed in reusable crates, and delivered chilled at 4°C.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8 text-sm">
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-brand-dark/10">
              <Truck className="w-5 h-5 text-brand-dark shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-brand-dark">5:30 AM Kitchens &amp; Curated Boxes</p>
                <p className="text-brand-dark/65 text-xs mt-0.5">
                  Serving VI, Ikoyi, Lekki Phase 1, Oniru &amp; Ikeja GRA
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#FAF8F5] border border-brand-dark/10">
              <ShieldCheck className="w-5 h-5 text-brand-dark shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-brand-dark">Digital Scale &amp; Crate Traceability</p>
                <p className="text-brand-dark/65 text-xs mt-0.5">
                  Zero rotten basket surprises, direct 48h harvest sourcing
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-brand-dark text-brand-light font-bold text-sm hover:opacity-95 transition-opacity"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp for Early Access
            </a>
            <a
              href="mailto:mohsani.hassan@gmail.com?subject=Farmmerce%20Early%20Access"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#FAF8F5] border border-brand-dark/15 text-brand-dark font-semibold text-sm hover:bg-brand-dark/5 transition-colors"
            >
              <Mail className="w-4 h-4" />
              mohsani.hassan@gmail.com
            </a>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-brand-dark/50">
        <span>Farmmerce — Direct Multi-Corridor Produce &amp; Cold-Chain Distribution</span>
        <span>Lagos, Nigeria · +234 706 873 5621</span>
      </footer>
    </div>
  );
}
