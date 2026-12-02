import SeedMark from './SeedMark';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';

const segments = [
  { number: '01', title: 'Fresh produce', detail: 'Everyday ingredients, straight to your kitchen.', category: 'Vegetables' },
  { number: '02', title: 'Agricultural inputs', detail: 'For your next growing season.', category: 'Agricultural Inputs' },
  { number: '03', title: 'Livestock & protein', detail: 'Explore poultry, livestock and farm protein.', category: 'Livestock' },
];

export default function Hero() {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  return (
    <section className="editorial-hero">
      <div className="editorial-hero-inner">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .55 }} className="editorial-hero-copy">
          <p className="editorial-eyebrow"><span /> Rooted in something better</p>
          <h1>A better market.<br />From the<br /><em>ground up.</em><SeedMark className="hero-seed-mark" /></h1>
          <p className="editorial-intro">From everyday ingredients to your next growing season.<br className="hidden sm:block" /> Connect with fresh produce, agricultural inputs and livestock from Farmmerce Direct and independent sellers.</p>
          <form className="editorial-search" onSubmit={event => { event.preventDefault(); navigate(search.trim() ? `/market?search=${encodeURIComponent(search.trim())}` : '/market'); }}>
            <Search size={19} aria-hidden="true" /><input aria-label="Search marketplace products" placeholder="What are you looking for?" value={search} onChange={event => setSearch(event.target.value)} /><button aria-label="Search marketplace" type="submit"><ArrowRight size={22} /></button>
          </form>
          <div className="editorial-explore"><span>Explore:</span><Link to="/market?category=Vegetables">Fresh produce</Link><Link to="/market?category=Agricultural%20Inputs">Farm inputs</Link><Link to="/market?category=Livestock">Livestock</Link></div>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7, delay: .1 }} className="editorial-hero-visual">
          <img className="editorial-harvest-photo" src="/harvest_standard_bundle_1775397565651.png" alt="A harvest basket with rice, vegetables, tubers and oil" />
          <div className="editorial-seed-stamp" aria-hidden="true"><SeedMark /><span>Good things</span><em>start here.</em></div>
          <Link className="editorial-image-caption" to="/market"><div><strong>From farm to kitchen…</strong><span>And everything that helps it grow.</span></div><ArrowRight size={23} /></Link>
        </motion.div>
      </div>
      <div className="editorial-segments" id="market-segments">{segments.map(segment => <button key={segment.number} onClick={() => navigate(`/market?category=${encodeURIComponent(segment.category)}`)}><span className="editorial-segment-number">{segment.number}</span><div><h2>{segment.title}</h2><p>{segment.detail}</p></div><ArrowRight size={21} /></button>)}</div>
    </section>
  );
}
