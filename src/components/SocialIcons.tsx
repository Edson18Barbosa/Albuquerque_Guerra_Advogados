import React, { useEffect, useState } from 'react';
import {
  getSiteSettings,
  fetchSiteSettingsAsync,
  getWhatsAppUrl,
  SiteSettings,
} from '../lib/settingsHelper';

export const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

export const LinkedinIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

export const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    <path d="M9.5 9.2c.2-.4.4-.4.7-.4h.4c.2 0 .4.1.5.4l.6 1.4c.1.2.1.4 0 .6l-.4.5c-.1.2-.1.4 0 .6a6.4 6.4 0 0 0 2.4 2.4c.2.1.4.1.6 0l.5-.4c.2-.1.4-.1.6 0l1.4.6c.3.1.4.3.4.5v.4c0 .3 0 .5-.4.7-.5.3-1.4.5-2.6.1a9.1 9.1 0 0 1-4.9-4.9c-.4-1.2-.2-2.1.1-2.6z" />
  </svg>
);

export const WhatsAppFloat: React.FC = () => {
  const [settings, setSettings] = useState<SiteSettings>(getSiteSettings());

  useEffect(() => {
    fetchSiteSettingsAsync().then(setSettings);
  }, []);

  const whatsappUrl = getWhatsAppUrl(settings?.contact_whatsapp);

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Conversar no WhatsApp"
      title="Conversar no WhatsApp"
      className="fixed bottom-6 right-6 z-40 group flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-b from-[#192424] to-[#0e1414] border border-[#D8CBB3]/45 hover:border-[#D8CBB3] ring-1 ring-inset ring-[#D8CBB3]/15 text-[#D8CBB3] hover:text-[#101616] shadow-[0_14px_34px_-6px_rgba(0,0,0,0.9)] transition-all duration-300 hover:-translate-y-1 backdrop-blur-xl overflow-hidden"
    >
      <span className="absolute top-0 inset-x-2 h-[1px] bg-gradient-to-r from-transparent via-[#D8CBB3]/60 to-transparent" />
      <span className="absolute inset-0 bg-gradient-to-br from-[#e7dcc7] to-[#D8CBB3] opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <WhatsAppIcon className="relative z-10 w-5 h-5" />
    </a>
  );
};
