import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import Logo from './Logo';
import SeedMark from './SeedMark';

export default function Footer() {
  const [feedback, setFeedback] = useState('');
  return <footer className="brand-footer">
    <div className="brand-footer-intro"><div><p className="brand-kicker">Rooted in better connections</p><h2>Good things.<br /><em>Grown together.</em></h2></div><SeedMark className="footer-seed" /><Link to="/market" className="brand-round-link" aria-label="Explore the marketplace"><ArrowUpRight size={32} /></Link></div>
    <div className="brand-footer-grid">
      <div><Link to="/" aria-label="Farmmerce"><Logo variant="light" className="h-8 w-40" /></Link><p>A meeting place for households, growers and the next generation of agricultural commerce.</p><span className="footer-model">Farmmerce Direct + independent sellers</span></div>
      <div><h3>The marketplace</h3><Link to="/market">Shop the market</Link><Link to="/#bundles">Family food bundles</Link><Link to="/#how-it-works">How it works</Link><Link to="/meal-planner">Meal planner</Link><Link to="/trace">Trace a product</Link></div>
      <div><h3>Your Farmmerce</h3><Link to="/login">Sign in</Link><Link to="/register">Create an account</Link><Link to="/dashboard">Partner dashboard</Link><Link to="/cart">Your basket</Link></div>
      <div><h3>A little closer to the harvest</h3><p>Seasonal finds and news from Farmmerce.</p><form onSubmit={event => { event.preventDefault(); setFeedback('Email updates are not open yet. Please check back for launch news.'); }}><label className="sr-only" htmlFor="harvest-news-email">Email address for newsletter</label><input id="harvest-news-email" type="email" placeholder="Your email address" required /><button aria-label="Check newsletter availability"><ArrowRight size={20} /></button></form><p className="footer-feedback" role="status">{feedback || 'Preparing for launch. Availability will be confirmed.'}</p></div>
    </div>
    <div className="brand-footer-bottom"><span>© {new Date().getFullYear()} Farmmerce</span><span>Fresh produce. Farm inputs. Livestock.</span><a href="#top">Back to the top ↑</a></div>
  </footer>;
}
