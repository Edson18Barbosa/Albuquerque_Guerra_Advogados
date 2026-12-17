import React, { useState, useEffect, useMemo } from 'react';
import {
  Briefcase,
  Landmark,
  Home,
  Users,
  Scale,
  Building2,
  ShieldCheck,
  HeartHandshake,
  Gavel,
  ScrollText,
  BookOpen,
  Award,
  Compass,
  FileCheck,
  Globe,
  KeyRound,
  ArrowUpRight
} from 'lucide-react';
import { DetailModal } from './DetailModal';
import { PracticeArea } from '../types';
import { supabase } from '../lib/supabase';
import { Logo } from './Logo';

const STORAGE_KEY = 'albuquerque_guerra_practice_areas';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Briefcase,
  Landmark,
  Home,
  Users,
  Scale,
  Building2,
  ShieldCheck,
  HeartHandshake,
  Gavel,
  ScrollText,
  BookOpen,
  Award,
  Compass,
  FileCheck,
  Globe,
  KeyRound,
};

const PRACTICE_ICON_POOL: React.ComponentType<{ className?: string }>[] = [
  Briefcase,
  Landmark,
  Scale,
  Building2,
  Home,
  ShieldCheck,
  HeartHandshake,
  Gavel,
  ScrollText,
  Users,
  BookOpen,
  Award,
  Compass,
  FileCheck,
  Globe,
  KeyRound,
];

const PRACTICE_KEYWORD_RULES: Array<{
  keywords: string[];
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { keywords: ['penal', 'criminal', 'crime', 'investigac'], icon: Gavel },
  { keywords: ['sindical', 'servidor', 'publico', 'funcional', 'administrativ'], icon: ScrollText },
  { keywords: ['trabalh', 'previdenci'], icon: Briefcase },
  { keywords: ['tributar', 'fiscal', 'impost'], icon: Landmark },
  { keywords: ['empresarial', 'societar', 'comercial', 'negocio', 'corporativ'], icon: Building2 },
  { keywords: ['consumidor', 'consumo', 'compliance', 'protecao'], icon: ShieldCheck },
  { keywords: ['terceiro setor', 'social', 'ong', 'entidade', 'associac', 'fundac'], icon: HeartHandshake },
  { keywords: ['civil', 'imobiliari', 'contrat', 'patrimon', 'famili', 'sucess'], icon: Home },
  { keywords: ['contencios', 'arbitrag', 'mediac', 'juridic'], icon: Scale },
];

const normalizePracticeText = (text: string) =>
  (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const initialDefaultAreas: PracticeArea[] = [
  {
    id: 'trabalhista',
    number: '01',
    title: 'Direito Trabalhista e Previdenciário',
    summary: 'Oferecemos uma ampla gama de serviços jurídicos relacionados ao Direito Trabalhista e Previdenciário, incluindo compliance trabalhista, consultoria, representação judicial e extrajudicial, negociação coletiva e individual.',
    fullContent: 'Oferecemos uma ampla gama de serviços jurídicos relacionados ao Direito Trabalhista e Previdenciário, incluindo compliance trabalhista, consultoria, representação judicial e extrajudicial, negociação coletiva e individual, entre outros.\n\nNossa abordagem combina rigor preventivo com atuação firme perante os órgãos de justiça, garantindo segurança nas relações de trabalho e proteção aos direitos previdenciários com foco na previsibilidade financeira e organizacional das empresas e clientes.',
    iconName: 'Briefcase',
  },
  {
    id: 'tributario',
    number: '02',
    title: 'Direito Tributário',
    summary: 'Oferecemos consultoria e representação jurídica em questões relacionadas ao Direito Tributário, incluindo planejamento tributário e defesa em processos administrativos e judiciais.',
    fullContent: 'Oferecemos consultoria e representação jurídica em questões relacionadas ao Direito Tributário, incluindo planejamento tributário, revisão de cargas fiscais, mitigação de riscos de autuação e defesa em processos administrativos e judiciais nas esferas municipal, estadual e federal.\n\nBuscamos otimizar a estrutura fiscal com estrita observância à legalidade, proporcionando economia legítima e segurança jurídica duradoura.',
    iconName: 'Landmark',
  },
  {
    id: 'civil',
    number: '03',
    title: 'Direito Civil, Imobiliário e do Consumidor',
    summary: 'Oferecemos consultoria e representação jurídica em questões relacionadas ao Direito Civil, Imobiliário e do Consumidor, nos Tribunais de Justiça, Juizados Especiais e unidades cartorárias.',
    fullContent: 'Oferecemos consultoria e representação jurídica em questões relacionadas ao Direito Civil, Imobiliário e do Consumidor, nos Tribunais de Justiça, Juizados Especiais e unidades cartorárias.\n\nAtuamos na estruturação e revisão de contratos, contencioso cível estratégico, regularização de imóveis, disputas possessórias e relações de consumo, sempre priorizando a resolução célere e vantajosa dos conflitos.',
    iconName: 'Home',
  },
  {
    id: 'terceiro-setor',
    number: '04',
    title: 'Terceiro Setor',
    summary: 'Fornecemos serviços jurídicos especializados para organizações do Terceiro Setor, incluindo orientação para a criação de entidades, elaboração de estatutos e obtenção de certificações.',
    fullContent: 'Fornecemos serviços jurídicos especializados para organizações do Terceiro Setor, incluindo orientação para a criação de entidades, elaboração de estatutos, obtenção de certificações (como CEBAS, utilidade pública), estruturação jurídica, parcerias com o Poder Público e acompanhamento de suas atividades estatutárias.\n\nApoiamos o ecossistema de impacto social com dedicação institucional e rigor normativo.',
    iconName: 'Users',
  },
];

export const PracticeAreas: React.FC = () => {
  const [selectedArea, setSelectedArea] = useState<PracticeArea | null>(null);
  const [areas, setAreas] = useState<PracticeArea[]>([]);

  useEffect(() => {
    const loadAreas = async () => {
      try {
        const { data, error } = await supabase
          .from('practice_areas')
          .select('*')
          .order('number', { ascending: true });
        
        if (error) throw error;

        if (data && data.length > 0) {
          setAreas(data);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } else {
          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored) {
            setAreas(JSON.parse(stored));
          } else {
            setAreas(initialDefaultAreas);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(initialDefaultAreas));
          }
        }
      } catch (e) {
        console.warn('Failed to load practice areas from supabase, loading local:', e);
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          setAreas(JSON.parse(stored));
        } else {
          setAreas(initialDefaultAreas);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(initialDefaultAreas));
        }
      }
    };
    loadAreas();
  }, []);

  const areasWithUniqueIcons = useMemo(() => {
    const sorted = [...areas].sort((a, b) => {
      const numA = parseInt(a.number, 10);
      const numB = parseInt(b.number, 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return (a.number || '').localeCompare(b.number || '');
    });

    const usedIcons = new Set<React.ComponentType<{ className?: string }>>();

    return sorted.map((area, idx) => {
      const normalizedTitle = normalizePracticeText(area.title);
      let chosenIcon: React.ComponentType<{ className?: string }> | null = null;

      // 1. Prefer an unused semantic match based on the legal practice area title
      for (const rule of PRACTICE_KEYWORD_RULES) {
        if (rule.keywords.some((kw) => normalizedTitle.includes(kw)) && !usedIcons.has(rule.icon)) {
          chosenIcon = rule.icon;
          break;
        }
      }

      // 2. Otherwise use the explicitly configured icon if it hasn't been used yet
      if (!chosenIcon && area.iconName && ICON_MAP[area.iconName] && !usedIcons.has(ICON_MAP[area.iconName])) {
        chosenIcon = ICON_MAP[area.iconName];
      }

      // 3. Fallback to first unused icon from pool
      if (!chosenIcon) {
        chosenIcon =
          PRACTICE_ICON_POOL.find((icon) => !usedIcons.has(icon)) ||
          PRACTICE_ICON_POOL[idx % PRACTICE_ICON_POOL.length];
      }

      usedIcons.add(chosenIcon);
      return {
        ...area,
        displayNumber: String(idx + 1).padStart(2, '0'),
        Icon: chosenIcon,
      };
    });
  }, [areas]);

  return (
    <section id="atuacao" className="py-24 md:py-32 bg-[#0c1212] relative overflow-hidden">
      {/* Layered Ambient Luxury Backdrop */}
      <div className="absolute inset-0 opacity-[0.025] bg-[radial-gradient(#D8CBB3_1px,transparent_1px)] [background-size:28px_28px] pointer-events-none" />
      <div className="absolute -top-24 right-1/4 w-[28rem] h-[28rem] bg-[#D8CBB3]/[0.04] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#374544]/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 pb-8 border-b border-[#D8CBB3]/20 relative">
          <div className="absolute bottom-0 left-0 w-32 h-[1px] bg-gradient-to-r from-[#D8CBB3] to-transparent" />
          <div>
            <span className="inline-flex items-center gap-2 text-[#D8CBB3] font-serif text-xs sm:text-sm tracking-[0.22em] uppercase mb-4">
              <span className="w-6 h-[1px] bg-[#D8CBB3]/60" />
              03 / ÁREAS DE ATUAÇÃO
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif text-[#FFFDF8] font-light max-w-2xl leading-tight">
              Atuação jurídica integrada e <span className="text-[#D8CBB3] italic">estratégica.</span>
            </h2>
          </div>
          <p className="text-[#F6F3EC]/70 text-sm md:text-base max-w-md mt-6 md:mt-0 font-light leading-relaxed">
            Soluções robustas para empresas, instituições e particulares, alinhando rigor técnico e visão de negócios.
          </p>
        </div>

        {/* Premium Interactive Cards Grid */}
        <div
          className={
            areasWithUniqueIcons.length === 1
              ? 'grid grid-cols-1 max-w-2xl mx-auto gap-8'
              : areasWithUniqueIcons.length % 2 === 0
              ? 'grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8'
              : 'flex flex-wrap justify-center gap-6 lg:gap-8'
          }
        >
          {areasWithUniqueIcons.map((area) => {
            const Icon = area.Icon;
            return (
              <div
                key={area.id}
                onClick={() => setSelectedArea(area)}
                className={`p-8 md:p-10 rounded-2xl bg-gradient-to-br from-[#162020] via-[#121a1a] to-[#0e1515] border border-[#D8CBB3]/18 hover:border-[#D8CBB3]/55 ring-1 ring-inset ring-white/[0.03] transition-all duration-500 group cursor-pointer flex flex-col justify-between shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)] hover:shadow-[0_25px_60px_-15px_rgba(216,203,179,0.12)] hover:-translate-y-1.5 relative overflow-hidden ${
                  areasWithUniqueIcons.length !== 1 && areasWithUniqueIcons.length % 2 !== 0
                    ? 'w-full md:w-[calc(50%-1rem)]'
                    : 'w-full'
                }`}
              >
                {/* Top champagne hairline accent */}
                <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#D8CBB3]/40 to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-500" />

                {/* Subtle warm radial glow on hover */}
                <div className="absolute -right-16 -top-16 w-52 h-52 bg-[#D8CBB3]/[0.04] rounded-full blur-3xl group-hover:bg-[#D8CBB3]/[0.12] transition-all duration-500 pointer-events-none" />

                {/* Monumental subtle editorial watermark number */}
                <span className="absolute top-5 right-7 font-serif text-5xl md:text-6xl text-[#D8CBB3]/[0.08] group-hover:text-[#D8CBB3]/[0.2] transition-colors duration-500 font-light select-none pointer-events-none">
                  {area.displayNumber}
                </span>

                <div className="relative z-10">
                  <div className="flex items-center gap-4 mb-7">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#2b3837] to-[#172121] border border-[#D8CBB3]/35 flex items-center justify-center text-[#D8CBB3] group-hover:scale-105 group-hover:bg-[#D8CBB3] group-hover:from-[#D8CBB3] group-hover:to-[#e7dcc7] group-hover:text-[#101616] group-hover:border-[#FFFDF8]/40 transition-all duration-300 shadow-lg">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] uppercase tracking-[0.22em] text-[#D8CBB3]/70 font-semibold">
                        Especialidade {area.displayNumber}
                      </span>
                      <div className="w-8 group-hover:w-14 h-[1px] bg-[#D8CBB3]/40 group-hover:bg-[#D8CBB3] transition-all duration-500 mt-1.5" />
                    </div>
                  </div>

                  <h3 className="text-2xl md:text-[1.65rem] font-serif text-[#FFFDF8] mb-4 group-hover:text-[#D8CBB3] transition-colors leading-snug pr-10">
                    {area.title}
                  </h3>

                  <p className="text-[#F6F3EC]/75 text-sm md:text-[15px] font-light leading-relaxed text-justify mb-8">
                    {area.summary}
                  </p>
                </div>

                <div className="relative z-10 pt-5 border-t border-[#D8CBB3]/12 flex items-center justify-between gap-4">
                  <span className="text-xs sm:text-sm font-medium text-[#D8CBB3] tracking-wider uppercase inline-flex items-center gap-3 group-hover:text-[#FFFDF8] transition-colors">
                    <span>Ver detalhes completos</span>
                    <span className="w-8 h-8 rounded-full border border-[#D8CBB3]/30 bg-[#D8CBB3]/5 flex items-center justify-center group-hover:bg-[#D8CBB3] group-hover:text-[#101616] group-hover:border-[#D8CBB3] transition-all duration-300">
                      <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </span>
                  </span>
                  <Logo variant="horizontal" className="h-4 sm:h-5 object-contain opacity-30 group-hover:opacity-65 transition-opacity duration-300" />
                </div>
              </div>
            );
          })}
        </div>

      </div>

      {/* Modal for practice area details */}
      <DetailModal
        isOpen={!!selectedArea}
        onClose={() => setSelectedArea(null)}
        title={selectedArea?.title || ''}
        subtitle={`Área de Atuação ${selectedArea?.number}`}
        content={selectedArea?.fullContent || ''}
      />
    </section>
  );
};
