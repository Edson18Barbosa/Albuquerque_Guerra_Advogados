import React, { useEffect, useState } from 'react';
import { ArrowRight, Mail } from 'lucide-react';
import { getSiteSettings, fetchSiteSettingsAsync, getWhatsAppUrl, SiteSettings } from '../lib/settingsHelper';
import { WhatsAppIcon } from './SocialIcons';

export const FinalCTA: React.FC = () => {
  const [settings, setSettings] = useState<SiteSettings>(getSiteSettings());

  useEffect(() => {
    fetchSiteSettingsAsync().then(setSettings);
  }, []);

  return (
    <section className="py-24 md:py-32 bg-[#101616] relative overflow-hidden text-center">
      {/* Background ambient lighting */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#151f1f] via-[#101616] to-[#151f1f] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[32rem] h-[32rem] bg-[#374544]/30 rounded-full blur-3xl pointer-events-none" />

      {/* Giant 3D Monogram Watermark */}
      <div className="absolute inset-0 flex items-center justify-center opacity-5 pointer-events-none">
        <span className="font-serif text-[18vw] font-bold text-[#D8CBB3] tracking-tighter">AG</span>
      </div>

      <div className="max-w-5xl mx-auto px-6 md:px-12 relative z-10">
        <div className="p-10 md:p-16 rounded-3xl bg-gradient-to-b from-[#162020]/70 via-[#111919]/80 to-[#0d1414]/85 border border-[#D8CBB3]/25 ring-1 ring-inset ring-white/[0.03] shadow-[0_28px_70px_-20px_rgba(0,0,0,0.85)] relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#D8CBB3]/55 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#D8CBB3]/30 to-transparent" />

          <span className="inline-flex items-center justify-center gap-3 text-[#D8CBB3] font-serif text-xs sm:text-sm tracking-[0.24em] uppercase mb-5">
            <span className="w-7 h-[1px] bg-[#D8CBB3]/60" />
            09 / INICIE SUA JORNADA JURÍDICA
            <span className="w-7 h-[1px] bg-[#D8CBB3]/60" />
          </span>

          <h2 className="text-3xl sm:text-5xl md:text-6xl font-serif text-[#FFFDF8] font-light leading-tight mb-6">
            Decisões mais seguras começam com orientação jurídica <span className="text-[#D8CBB3] italic">estratégica.</span>
          </h2>

          <p className="text-[#F6F3EC]/75 text-lg md:text-xl font-light max-w-2xl mx-auto mb-12 leading-relaxed">
            Converse com nossa equipe e apresente as necessidades da sua empresa, organização ou relação jurídica.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="#contato"
              className="px-8 py-4 rounded-xl bg-gradient-to-r from-[#D8CBB3] to-[#e5dac4] hover:from-[#FFFDF8] hover:to-[#FFFDF8] text-[#101616] font-semibold text-base transition-all shadow-[0_14px_35px_-10px_rgba(216,203,179,0.4)] hover:-translate-y-0.5 flex items-center gap-3 group"
            >
              <span>Fale com o escritório</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </a>

            <a
              href={getWhatsAppUrl(settings?.contact_whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-8 py-4 rounded-xl bg-[#374544]/60 hover:bg-[#374544] text-[#FFFDF8] font-medium text-base transition-all border border-[#D8CBB3]/35 hover:border-[#D8CBB3] flex items-center gap-3 group"
            >
              <WhatsAppIcon className="w-5 h-5 text-[#D8CBB3]" />
              <span>Conversar no WhatsApp</span>
            </a>

            <a
              href={`mailto:${settings?.contact_email || 'contato@albuquerqueguerra.adv.br'}`}
              className="px-8 py-4 rounded-xl bg-[#374544]/50 hover:bg-[#374544]/85 text-[#F6F3EC] font-medium text-base transition-all border border-[#D8CBB3]/30 hover:border-[#D8CBB3]/70 flex items-center gap-3"
            >
              <Mail className="w-5 h-5 text-[#D8CBB3]" />
              <span>Enviar um e-mail</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
