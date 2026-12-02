import { ArrowUpRight, ShoppingBag, Users, Sprout } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import SeedMark from './SeedMark';

const principles = [
  { title: 'A market for everyday life.', copy: 'Shop ingredients for your kitchen, a bundle for the household, or supplies for the next growing season.', icon: ShoppingBag },
  { title: 'People behind the produce.', copy: 'See who is selling each item, with Farmmerce Direct and independent suppliers clearly identified.', icon: Users },
  { title: 'Room to grow, together.', copy: 'From individual purchases to shared group deals, choose the way of shopping that works for you.', icon: Sprout },
];
export default function Features() {
  return <section id="how-it-works" className="brand-approach"><div className="brand-section-heading"><div><p className="brand-kicker">The Farmmerce approach</p><h2>Closer to the source.<br /><em>Clearer at every step.</em></h2></div><p>A practical marketplace for the people who grow, supply and buy. Thoughtfully connected, from the ground up.</p></div>
    <div className="brand-principles">{principles.map(({title,copy,icon: Icon},i) => <motion.article key={title} initial={{opacity:0,y:12}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*.06,duration:.35}}><span className="principle-number">0{i+1}</span><Icon size={28} strokeWidth={1.2}/><h3>{title}</h3><p>{copy}</p></motion.article>)}</div>
    <div className="brand-how"><div><SeedMark /><h3>From browsing<br />to your basket.</h3></div><ol><li><span>01</span><div><strong>Find your essentials</strong><p>Browse products, inspect bundle contents or explore a group deal.</p></div></li><li><span>02</span><div><strong>Check the details</strong><p>Review the seller, quantities and price before placing your order.</p></div></li><li><span>03</span><div><strong>Plan the handover</strong><p>Confirm availability and the collection or delivery arrangements offered for your order.</p></div></li></ol><Link to="/market">Explore the market <ArrowUpRight size={20}/></Link></div>
  </section>;
}
