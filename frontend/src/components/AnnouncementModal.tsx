import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles, Sprout, ShoppingBasket, ShieldCheck, X } from 'lucide-react';
import { SPLASH_ANNOUNCEMENT } from '../config';
import SeedMark from './SeedMark';

export default function AnnouncementModal() {
  const storageKey = `farmmerce_splash_dismissed:${SPLASH_ANNOUNCEMENT.title}|${SPLASH_ANNOUNCEMENT.message}`;
  const [open, setOpen] = useState(() => {
    if (!SPLASH_ANNOUNCEMENT.enabled) return false;
    try {
      return sessionStorage.getItem(storageKey) !== '1';
    } catch {
      return true;
    }
  });

  const dismiss = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(storageKey, '1');
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!SPLASH_ANNOUNCEMENT.enabled) return null;

  const isExternalLink = /^https?:\/\//i.test(SPLASH_ANNOUNCEMENT.ctaLink);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="brand-splash-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={dismiss}
          role="presentation"
        >
          <motion.div
            className={`brand-splash-card${SPLASH_ANNOUNCEMENT.image ? ' brand-splash-card--split' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="farmmerce-splash-title"
            initial={{ opacity: 0, y: 26, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 280, damping: 24 }}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="brand-splash-close"
              aria-label="Close announcement"
              onClick={dismiss}
            >
              <X size={18} />
            </button>

            {SPLASH_ANNOUNCEMENT.image && (
              <div className="brand-splash-media">
                <img
                  src={SPLASH_ANNOUNCEMENT.image}
                  alt="Smiling farmer harvesting fresh ripe tomatoes for Farmmerce"
                />
                <div className="brand-splash-media-glow" aria-hidden="true" />

                {SPLASH_ANNOUNCEMENT.sticker && (
                  <motion.div
                    className="brand-splash-sticker"
                    initial={{ rotate: -14, scale: 0.7, opacity: 0 }}
                    animate={{ rotate: -6, scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.14 }}
                  >
                    <SeedMark />
                    <span>{SPLASH_ANNOUNCEMENT.sticker}</span>
                  </motion.div>
                )}

                <div className="brand-splash-caption">
                  <span>Farm-direct &amp; traceable</span>
                </div>
              </div>
            )}

            <div className="brand-splash-body">
              {SPLASH_ANNOUNCEMENT.badge && (
                <div className="brand-splash-pill">
                  <Sparkles size={13} aria-hidden="true" />
                  <span>{SPLASH_ANNOUNCEMENT.badge}</span>
                </div>
              )}

              <h2 id="farmmerce-splash-title">{SPLASH_ANNOUNCEMENT.title}</h2>
              <p>{SPLASH_ANNOUNCEMENT.message}</p>

              <div className="brand-splash-perks" aria-label="Highlights">
                <span>
                  <Sprout size={14} aria-hidden="true" /> Freshly harvested
                </span>
                <span>
                  <ShoppingBasket size={14} aria-hidden="true" /> Curated bundles
                </span>
                <span>
                  <ShieldCheck size={14} aria-hidden="true" /> Batch traced
                </span>
              </div>

              <div className="brand-splash-actions">
                {SPLASH_ANNOUNCEMENT.ctaLabel &&
                  (isExternalLink ? (
                    <a
                      href={SPLASH_ANNOUNCEMENT.ctaLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="brand-splash-primary"
                      onClick={dismiss}
                    >
                      <span>{SPLASH_ANNOUNCEMENT.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </a>
                  ) : (
                    <Link
                      to={SPLASH_ANNOUNCEMENT.ctaLink}
                      className="brand-splash-primary"
                      onClick={dismiss}
                    >
                      <span>{SPLASH_ANNOUNCEMENT.ctaLabel}</span>
                      <ArrowRight size={16} />
                    </Link>
                  ))}
                <button
                  type="button"
                  className="brand-splash-secondary"
                  onClick={dismiss}
                >
                  Maybe later
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
