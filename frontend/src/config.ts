export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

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
