import React, { useEffect, useState } from 'react';
import { ArrowDown, Shield, ChevronRight } from 'lucide-react';
import { Monogram3D } from './Monogram3D';
import { getSiteSettings, fetchSiteSettingsAsync, SiteSettings } from '../lib/settingsHelper';

export const Hero: React.FC = () => {
  const [settings, setSettings] = useState<SiteSettings>(getSiteSettings());

  useEffect(() => {
    fetchSiteSettingsAsync().then(setSettings);
  }, []);

  if (!settings) return null;

  return (
    <section className="relative min-h-screen flex items-center justify-center pt-28 pb-14 overflow-hidden bg-gradient-to-b from-[#0d1313] via-[#131c1c] to-[#101616]">
      {/* Architectural ambient lighting */}
      <div className="absolute top-1/4 left-1/4 w-[32rem] h-[32rem] bg-[#374544]/35 rounded-full blur-[130px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[36rem] h-[36rem] bg-[#D8CBB3]/[0.08] rounded-full blur-[150px] pointer-events-none" />

      {/* Subtle architectural framing lines */}
      <div className="absolute inset-x-0 top-24 h-[1px] bg-gradient-to-r from-transparent via-[#D8CBB3]/15 to-transparent pointer-events-none" />

      {/* Grid overlay pattern */}
      <div className="absolute inset-0 opacity-[0.035] bg-[radial-gradient(#D8CBB3_1.2px,transparent_1.2px)] [background-size:34px_34px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          
          {/* Left Column: Text & Content */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">

            {/* Eyebrow Subtitle */}
            <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-[#151f1f]/80 border border-[#D8CBB3]/25 backdrop-blur-md mb-6 shadow-sm">
              <span className="w-5 h-[1px] bg-[#D8CBB3]" />
              <span className="text-[#D8CBB3] text-[11px] md:text-xs font-semibold tracking-[0.26em] uppercase">
                {settings.hero_subtitle}
              </span>
            </div>

            {/* Main Title */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-[4.25rem] font-serif font-light text-[#FFFDF8] tracking-tight leading-[1.06] mb-6">
              {settings.hero_title_part1}{' '}
              <span className="italic font-normal bg-gradient-to-r from-[#D8CBB3] via-[#FFFDF8] to-[#D8CBB3] bg-clip-text text-transparent">
                {settings.hero_title_italic}
              </span>
            </h1>

            {/* Description */}
            <p className="text-[#F6F3EC]/80 text-base sm:text-lg md:text-[1.15rem] font-light leading-relaxed max-w-2xl mb-10">
              {settings.hero_description}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 w-full sm:w-auto">
              <a
                href={settings.hero_cta_link}
                className="px-7 py-4 rounded-xl bg-gradient-to-r from-[#D8CBB3] to-[#e5dac4] text-[#101616] font-semibold text-sm tracking-wide hover:from-[#FFFDF8] hover:to-[#FFFDF8] transition-all duration-300 shadow-[0_14px_35px_-10px_rgba(216,203,179,0.4)] hover:-translate-y-0.5 flex items-center justify-center gap-3 group"
              >
                <span>{settings.hero_cta_text}</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>

              <a
                href="#valores"
                className="px-7 py-4 rounded-xl bg-[#374544]/45 hover:bg-[#374544]/80 backdrop-blur-md text-[#F6F3EC] font-medium text-sm tracking-wide transition-all duration-300 border border-[#D8CBB3]/30 hover:border-[#D8CBB3]/70 shadow-lg flex items-center justify-center"
              >
                Nossa essência
              </a>

              <a
                href="#contato"
                className="px-6 py-4 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] text-[#D8CBB3] font-medium text-sm tracking-wide transition-all duration-300 flex items-center justify-center border border-white/10 hover:border-[#D8CBB3]/30"
              >
                Fale com o escritório
              </a>
            </div>

            {/* Bottom 3 Pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-14 pt-8 border-t border-[#D8CBB3]/20 w-full">
              <div className="flex flex-col sm:pr-4 sm:border-r sm:border-[#D8CBB3]/15">
                <span className="text-[#D8CBB3] font-serif text-2xl md:text-[1.7rem] font-semibold tracking-wide">Contencioso</span>
                <span className="text-[#F6F3EC]/65 text-xs mt-1 font-light">Estratégia e rigor processual</span>
              </div>
              <div className="flex flex-col sm:px-2 sm:border-r sm:border-[#D8CBB3]/15">
                <span className="text-[#D8CBB3] font-serif text-2xl md:text-[1.7rem] font-semibold tracking-wide">Consultivo</span>
                <span className="text-[#F6F3EC]/65 text-xs mt-1 font-light">Prevenção e segurança jurídica</span>
              </div>
              <div className="flex flex-col sm:pl-2">
                <span className="text-[#D8CBB3] font-serif text-2xl md:text-[1.7rem] font-semibold tracking-wide">Ética</span>
                <span className="text-[#F6F3EC]/65 text-xs mt-1 font-light">Transparência constante</span>
              </div>
            </div>

          </div>

          {/* Right Column: Interactive 3D Monogram & Cinematic Visual Showcase */}
          <div className="lg:col-span-5 relative flex flex-col items-center justify-center">
            
            {/* Interactive 3D Monogram Showcase */}
            <Monogram3D />

            {/* Secondary Professional Atmosphere Card */}
            <div className="w-full mt-6 p-6 rounded-2xl bg-gradient-to-br from-[#162020]/90 to-[#0e1414]/90 backdrop-blur-xl border border-[#D8CBB3]/30 ring-1 ring-inset ring-white/[0.04] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)] flex items-center justify-between group hover:border-[#D8CBB3]/70 transition-all duration-300 relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#D8CBB3]/50 to-transparent" />
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#374544] to-[#1e2828] border border-[#D8CBB3]/40 flex items-center justify-center text-[#D8CBB3] shadow-md group-hover:scale-105 transition-transform">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-serif text-[#FFFDF8] font-medium text-lg tracking-wide">Advocacia de Excelência</h4>
                  <p className="text-xs text-[#F6F3EC]/65 tracking-wider uppercase mt-0.5">Recife • Pernambuco • Brasil</p>
                </div>
              </div>
              <a
                href="#escritorio"
                className="w-10 h-10 rounded-full bg-[#D8CBB3]/15 border border-[#D8CBB3]/30 hover:bg-[#D8CBB3] text-[#D8CBB3] hover:text-[#101616] transition-all flex items-center justify-center shadow-md shrink-0"
                aria-label="Saiba mais"
              >
                <ChevronRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
              </a>
            </div>

          </div>

        </div>

        {/* Clean Architectural Scroll Indicator */}
        <a
          href="#escritorio"
          className="w-fit mx-auto flex flex-col items-center justify-center text-center mt-14 opacity-70 hover:opacity-100 transition-opacity group"
        >
          <span className="text-[10px] uppercase tracking-[0.32em] text-[#D8CBB3] mb-3">Role para explorar</span>
          <div className="w-px h-8 bg-gradient-to-b from-[#D8CBB3] to-transparent mb-1 group-hover:h-10 transition-all duration-300" />
          <ArrowDown className="w-3.5 h-3.5 text-[#D8CBB3] animate-bounce" />
        </a>

      </div>
    </section>
  );
};
