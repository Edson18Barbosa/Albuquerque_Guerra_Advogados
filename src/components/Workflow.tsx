import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  FileText,
  Compass,
  SlidersHorizontal,
  FileCheck,
  Briefcase,
  Activity,
  Users,
  CheckCircle2,
  ClipboardCheck,
  Scale,
  ShieldCheck,
  Target,
  TrendingUp,
  MessageSquare,
  Calendar,
  BookOpen,
  Award,
  Landmark,
  Layers
} from 'lucide-react';
import { supabase } from '../lib/supabase';

const STORAGE_KEY = 'albuquerque_guerra_site_workflow';

interface WorkflowStep {
  id: string;
  number: string;
  title: string;
  description: string;
}

const initialDefaultSteps: WorkflowStep[] = [
  {
    id: 'step1',
    number: '01',
    title: 'Compreender',
    description: 'Analisamos o contexto, as necessidades, os riscos e os objetivos envolvidos.'
  },
  {
    id: 'step2',
    number: '02',
    title: 'Planejar',
    description: 'Construímos uma estratégia jurídica clara, responsável e adequada à realidade apresentada.'
  },
  {
    id: 'step3',
    number: '03',
    title: 'Atuar',
    description: 'Aplicamos o conhecimento técnico de forma diligente, estratégica e organizada.'
  },
  {
    id: 'step4',
    number: '04',
    title: 'Acompanhar',
    description: 'Monitoramos os próximos passos e mantemos o cliente informado durante toda a atuação.'
  }
];

const WORKFLOW_ICON_POOL = [
  Search,
  FileText,
  Compass,
  SlidersHorizontal,
  Target,
  FileCheck,
  Briefcase,
  Activity,
  Users,
  CheckCircle2,
  ClipboardCheck,
  Scale,
  ShieldCheck,
  TrendingUp,
  MessageSquare,
  Calendar,
  BookOpen,
  Award,
  Landmark,
  Layers,
];

const KEYWORD_ICON_RULES: Array<{
  keywords: string[];
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { keywords: ['acolher', 'escutar', 'ouvir', 'atendimento', 'contato', 'receber'], icon: MessageSquare },
  { keywords: ['compreender', 'diagnost', 'analis', 'levant', 'estud', 'investig'], icon: Search },
  { keywords: ['planej', 'estrateg', 'direcion', 'orient'], icon: Compass },
  { keywords: ['proposta', 'document', 'elabor', 'parecer'], icon: FileText },
  { keywords: ['ajust', 'adequ', 'revis', 'personaliz'], icon: SlidersHorizontal },
  { keywords: ['contrat', 'formaliz', 'acordo', 'assin', 'escopo'], icon: FileCheck },
  { keywords: ['atuar', 'execut', 'operar', 'agir', 'conduz'], icon: Briefcase },
  { keywords: ['monitor', 'report', 'acompanh', 'relat'], icon: Activity },
  { keywords: ['alinhar', 'reuni', 'equipe', 'proxim'], icon: Users },
  { keywords: ['conclu', 'encerr', 'finaliz', 'entreg'], icon: CheckCircle2 },
  { keywords: ['avali', 'indicador', 'audit', 'desempenh', 'mensur'], icon: ClipboardCheck },
  { keywords: ['juridic', 'defesa', 'tribunal', 'contencios', 'media'], icon: Scale },
  { keywords: ['proteg', 'segur', 'compliance', 'preven'], icon: ShieldCheck },
  { keywords: ['objetiv', 'meta', 'foco'], icon: Target },
  { keywords: ['resultad', 'cresc', 'otimiz', 'evolu'], icon: TrendingUp },
  { keywords: ['prazo', 'cronogram', 'agend'], icon: Calendar },
];

const normalizeText = (text: string) =>
  (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const Workflow: React.FC = () => {
  const [steps, setSteps] = useState<WorkflowStep[]>([]);

  useEffect(() => {
    const loadSteps = async () => {
      try {
        const { data, error } = await supabase
          .from('site_workflow')
          .select('*')
          .order('number');
        
        if (error) throw error;

        if (data && data.length > 0) {
          setSteps(data);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } else {
          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored) {
            setSteps(JSON.parse(stored));
          } else {
            setSteps(initialDefaultSteps);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(initialDefaultSteps));
          }
        }
      } catch (e) {
        console.warn('Failed to load steps from supabase, loading local:', e);
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          setSteps(JSON.parse(stored));
        } else {
          setSteps(initialDefaultSteps);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(initialDefaultSteps));
        }
      }
    };
    loadSteps();
  }, []);

  const stepsWithUniqueIcons = useMemo(() => {
    const sorted = [...steps].sort((a, b) => {
      const numA = parseInt(a.number, 10);
      const numB = parseInt(b.number, 10);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return (a.number || '').localeCompare(b.number || '');
    });

    const usedIcons = new Set<React.ComponentType<{ className?: string }>>();

    return sorted.map((step, idx) => {
      const normalizedTitle = normalizeText(step.title);
      let chosenIcon: React.ComponentType<{ className?: string }> | null = null;

      // 1. Prefer an unused semantic match based on step title
      for (const rule of KEYWORD_ICON_RULES) {
        if (rule.keywords.some((kw) => normalizedTitle.includes(kw)) && !usedIcons.has(rule.icon)) {
          chosenIcon = rule.icon;
          break;
        }
      }

      // 2. Otherwise pick the first unused icon from the curated pool
      if (!chosenIcon) {
        chosenIcon =
          WORKFLOW_ICON_POOL.find((icon) => !usedIcons.has(icon)) ||
          WORKFLOW_ICON_POOL[idx % WORKFLOW_ICON_POOL.length];
      }

      usedIcons.add(chosenIcon);
      return {
        ...step,
        displayNumber: String(idx + 1).padStart(2, '0'),
        Icon: chosenIcon,
      };
    });
  }, [steps]);

  if (stepsWithUniqueIcons.length === 0) return null;

  return (
    <section className="py-24 md:py-32 bg-[#111919] relative overflow-hidden">
      {/* Layered Luxury Ambient Backdrop */}
      <div className="absolute inset-0 opacity-[0.025] bg-[radial-gradient(#D8CBB3_1px,transparent_1px)] [background-size:28px_28px] pointer-events-none" />
      <div className="absolute top-0 right-1/4 w-[26rem] h-[26rem] bg-[#374544]/25 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-[#D8CBB3]/[0.04] rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-20">
          <span className="inline-flex items-center justify-center gap-3 text-[#D8CBB3] font-serif text-xs sm:text-sm tracking-[0.24em] uppercase mb-4">
            <span className="w-8 h-[1px] bg-gradient-to-r from-transparent to-[#D8CBB3]/70" />
            06 / MÉTODO DE TRABALHO
            <span className="w-8 h-[1px] bg-gradient-to-l from-transparent to-[#D8CBB3]/70" />
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif text-[#FFFDF8] font-light mb-6 leading-tight">
            Nossa forma de <span className="text-[#D8CBB3] italic">atuação.</span>
          </h2>
          <p className="text-[#F6F3EC]/75 text-base md:text-lg font-light leading-relaxed">
            Um processo metodológico estruturado para garantir segurança, previsibilidade e excelência em cada caso.
          </p>
        </div>

        {/* Centered Editorial Timeline Grid (balances trailing rows automatically) */}
        <div
          className={
            stepsWithUniqueIcons.length === 1
              ? 'grid grid-cols-1 max-w-md mx-auto gap-6 lg:gap-7 relative'
              : stepsWithUniqueIcons.length === 2
              ? 'grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-6 lg:gap-8 relative'
              : 'flex flex-wrap justify-center gap-6 lg:gap-7 relative'
          }
        >
          
          {stepsWithUniqueIcons.map((step) => {
            const Icon = step.Icon;
            const widthClass =
              stepsWithUniqueIcons.length <= 2
                ? 'w-full'
                : stepsWithUniqueIcons.length === 3
                ? 'w-full md:w-[calc(50%-0.875rem)] lg:w-[calc(33.333%-1.17rem)]'
                : 'w-full md:w-[calc(50%-0.875rem)] lg:w-[calc(33.333%-1.17rem)] xl:w-[calc(25%-1.32rem)]';

            return (
              <div
                key={step.id || step.displayNumber}
                className={`${widthClass} p-7 md:p-8 rounded-2xl bg-gradient-to-b from-[#172222]/95 via-[#121b1b]/95 to-[#0d1414]/95 border border-[#D8CBB3]/18 hover:border-[#D8CBB3]/55 ring-1 ring-inset ring-white/[0.03] transition-all duration-500 group flex flex-col justify-between shadow-[0_18px_45px_-20px_rgba(0,0,0,0.75)] hover:shadow-[0_24px_55px_-18px_rgba(216,203,179,0.14)] hover:-translate-y-1.5 relative overflow-hidden`}
              >
                {/* Top champagne hairline sheen */}
                <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#D8CBB3]/40 to-transparent opacity-45 group-hover:opacity-100 transition-opacity duration-500" />

                {/* Subtle warm radial glow on hover */}
                <div className="absolute -right-12 -top-12 w-36 h-36 bg-[#D8CBB3]/[0.04] rounded-full blur-2xl group-hover:bg-[#D8CBB3]/[0.12] transition-all duration-500 pointer-events-none" />

                {/* Monumental serif step watermark */}
                <span className="absolute top-4 right-6 font-serif text-5xl text-[#D8CBB3]/[0.08] group-hover:text-[#D8CBB3]/[0.2] transition-colors duration-500 font-light select-none pointer-events-none">
                  {step.displayNumber}
                </span>

                <div className="space-y-6 relative z-10">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#2b3837] to-[#172121] border border-[#D8CBB3]/30 flex items-center justify-center text-[#D8CBB3] group-hover:scale-105 group-hover:bg-[#D8CBB3] group-hover:from-[#D8CBB3] group-hover:to-[#e7dcc7] group-hover:text-[#101616] transition-all duration-300 shadow-md shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.22em] text-[#D8CBB3]/70 font-semibold px-2.5 py-1 rounded-full bg-[#D8CBB3]/[0.06] border border-[#D8CBB3]/15">
                      Etapa {step.displayNumber}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-lg font-serif font-medium text-[#FFFDF8] group-hover:text-[#D8CBB3] transition-colors tracking-wide leading-snug">
                      {step.title}
                    </h3>
                    <div className="w-8 group-hover:w-14 h-[1px] bg-[#D8CBB3]/40 group-hover:bg-[#D8CBB3] transition-all duration-500" />
                    <p className="text-sm text-[#F6F3EC]/75 leading-relaxed font-light text-justify">
                      {step.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
