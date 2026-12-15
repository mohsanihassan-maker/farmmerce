export const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:3001/api');

const disabledValues = new Set(['false', '0', 'off', 'none']);

const readEnv = (value: string | undefined) => (typeof value === 'string' ? value.trim() : '');

const announcementEnabledRaw = readEnv(import.meta.env.VITE_ANNOUNCEMENT_ENABLED).toLowerCase();
const announcementTextRaw = readEnv(import.meta.env.VITE_ANNOUNCEMENT_TEXT);
const announcementBadgeRaw = readEnv(import.meta.env.VITE_ANNOUNCEMENT_BADGE);
const announcementLinkRaw = readEnv(import.meta.env.VITE_ANNOUNCEMENT_LINK);

export const ANNOUNCEMENT = {
  enabled: !disabledValues.has(announcementEnabledRaw) && !disabledValues.has(announcementTextRaw.toLowerCase()),
  text: announcementTextRaw || 'A fresh perspective on agricultural commerce',
  badge: disabledValues.has(announcementBadgeRaw.toLowerCase())
    ? ''
    : announcementBadgeRaw || 'Preparing for launch',
  link: announcementLinkRaw,
};

const splashEnabledRaw = readEnv(import.meta.env.VITE_SPLASH_ENABLED).toLowerCase();
const splashBadgeRaw = readEnv(import.meta.env.VITE_SPLASH_BADGE);
const splashTitleRaw = readEnv(import.meta.env.VITE_SPLASH_TITLE);
const splashMessageRaw = readEnv(import.meta.env.VITE_SPLASH_MESSAGE);
const splashCtaLabelRaw = readEnv(import.meta.env.VITE_SPLASH_CTA_LABEL);
const splashCtaLinkRaw = readEnv(import.meta.env.VITE_SPLASH_CTA_LINK);
const splashImageRaw = readEnv(import.meta.env.VITE_SPLASH_IMAGE);
const splashStickerRaw = readEnv(import.meta.env.VITE_SPLASH_STICKER);

export const SPLASH_ANNOUNCEMENT = {
  enabled: !disabledValues.has(splashEnabledRaw),
  badge: disabledValues.has(splashBadgeRaw.toLowerCase()) ? '' : splashBadgeRaw || 'Fresh Announcement',
  title: splashTitleRaw || 'Good things are fresh off the farm',
  message:
    splashMessageRaw ||
    'Say hello to farm-direct produce, curated harvest bundles, and traceable ingredients—straight from trusted growers to your table.',
  ctaLabel: disabledValues.has(splashCtaLabelRaw.toLowerCase())
    ? ''
    : splashCtaLabelRaw || 'Browse fresh harvest',
  ctaLink: splashCtaLinkRaw || '/market',
  image: disabledValues.has(splashImageRaw.toLowerCase())
    ? ''
    : splashImageRaw || '/splash-farmer.jpg',
  sticker: disabledValues.has(splashStickerRaw.toLowerCase())
    ? ''
    : splashStickerRaw || 'Harvest season!',
};
