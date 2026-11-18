import React, { useState } from 'react';
import { capabilities, projectEngagementTypes } from '../data/capabilities';
import { BlurGlideTitle } from './animations/BlurGlideTitle';
import { GlideTile } from './animations/GlideTile';
import {
  Code2,
  Cpu,
  Wrench,
  Server,
  ShieldCheck,
  Globe,
  Workflow,
  Headphones,
  Mail,
  PhoneCall,
  Layers,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

const iconMap: Record<string, React.ElementType> = {
  Code2,
  Cpu,
  Wrench,
  Server,
  ShieldCheck,
  Globe,
  Workflow,
  Headphones,
};

const quickOfferings = [
  { label: 'Custom Software', icon: Code2, targetId: 'custom-software' },
  { label: 'Management Systems', icon: Layers, targetId: 'custom-software' },
  { label: 'AI Automation', icon: Cpu, targetId: 'ai-automation' },
  { label: 'Voice Agents', icon: Headphones, targetId: 'ai-automation' },
  { label: 'Automated Receptionists', icon: PhoneCall, targetId: 'ai-automation' },
  { label: 'Modern Websites', icon: Globe, targetId: 'websites-platforms' },
  { label: 'Workflows & Logic', icon: Workflow, targetId: 'workflows-email' },
  { label: 'Email Automation', icon: Mail, targetId: 'workflows-email' },
  { label: 'Support for Existing Solutions', icon: Wrench, targetId: 'system-enhancement' },
];

export const Capabilities: React.FC = () => {
  const [selectedId, setSelectedId] = useState(capabilities[0].id);

  const activeCapability = capabilities.find((c) => c.id === selectedId) || capabilities[0];
  const ActiveIcon = iconMap[activeCapability.iconName] || Code2;

  const scrollToContact = () => {
    const el = document.getElementById('contact');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="capabilities" className="py-24 sm:py-32 bg-[#FAFBFC] relative border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-uploom-700 bg-uploom-50 px-3 py-1 rounded-full mb-4">
            <span>Capabilities & Services</span>
          </div>

          {/* Animated Blurry Glide Title */}
          <BlurGlideTitle
            text="From the first idea to production."
            className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950 leading-tight mb-6"
          />

          <p className="text-base sm:text-lg text-gray-600 leading-relaxed text-pretty">
            UpLoom delivers end-to-end engineering across software, artificial intelligence, and automated operations.
            Whether you need custom software, a management system, conversational voice agents, an automated receptionist,
            a high-performance website, or dedicated support for an existing solution — we deliver production-ready systems.
          </p>
        </div>

        {/* Quick Offerings Navigation Bar */}
        <div className="mb-14">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs uppercase tracking-wider text-gray-500 font-semibold">
              Core Offerings
            </span>
            <span className="text-gray-300">|</span>
            <span className="text-xs text-gray-500">
              Select any service to explore engineering details:
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {quickOfferings.map((offering, idx) => {
              const Icon = offering.icon;
              const isActive = selectedId === offering.targetId;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedId(offering.targetId)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer border ${
                    isActive
                      ? 'bg-gray-950 text-white border-gray-950 shadow-sm'
                      : 'bg-white text-gray-700 border-gray-200/90 hover:border-uploom-400 hover:text-uploom-700'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-uploom-400' : 'text-gray-500'}`} />
                  <span>{offering.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Creative Split Editorial / Blueprint Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-20">
          {/* Left Column: Capability Selector Tabs */}
          <div className="lg:col-span-5 space-y-3">
            {capabilities.map((cap, idx) => {
              const Icon = iconMap[cap.iconName] || Code2;
              const isSelected = cap.id === selectedId;

              return (
                <GlideTile key={cap.id} delay={idx * 0.06} yOffset={12}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(cap.id)}
                    className={`w-full text-left p-5 rounded-2xl transition-all duration-200 border cursor-pointer flex items-start gap-4 ${
                      isSelected
                        ? 'bg-white border-uploom-500 shadow-card ring-1 ring-uploom-500/20'
                        : 'bg-white/60 hover:bg-white border-gray-200/80 hover:border-gray-300'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-uploom-500 text-slate-950 font-bold'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-xs font-bold text-gray-400">
                          Capability {cap.letter}
                        </span>
                        {cap.badge && (
                          <span
                            className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              isSelected
                                ? 'bg-uploom-100 text-uploom-800 font-semibold'
                                : 'bg-gray-100 text-gray-500'
                            }`}
                          >
                            {cap.badge}
                          </span>
                        )}
                      </div>
                      <h3
                        className={`text-base sm:text-lg font-bold transition-colors ${
                          isSelected ? 'text-gray-950' : 'text-gray-700'
                        }`}
                      >
                        {cap.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-500 line-clamp-1 mt-0.5">
                        {cap.tagline}
                      </p>
                    </div>
                  </button>
                </GlideTile>
              );
            })}
          </div>

          {/* Right Column: Active Capability Blueprint Details */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200/80 p-8 sm:p-10 shadow-card">
            {/* Header info */}
            <div className="flex items-center justify-between pb-6 border-b border-gray-100 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-uploom-50 border border-uploom-200/60 flex items-center justify-center text-uploom-700">
                  <ActiveIcon className="w-6 h-6" />
                </div>
                <div>
                  <span className="font-mono text-xs font-bold text-uploom-700 tracking-wider uppercase">
                    Capability {activeCapability.letter}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-950">
                    {activeCapability.title}
                  </h3>
                </div>
              </div>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1 bg-gray-50 text-gray-600 rounded-full border border-gray-200">
                <Sparkles className="w-3.5 h-3.5 text-uploom-500" />
                Production Grade
              </span>
            </div>

            {/* Description */}
            <p className="text-base sm:text-lg text-gray-600 leading-relaxed mb-8">
              {activeCapability.description}
            </p>

            {/* Practical Examples */}
            <div className="mb-8">
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">
                Scope & Specialized Workflows
              </h4>
              <div className="flex flex-wrap gap-2">
                {activeCapability.items.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-gray-50 border border-gray-200 text-gray-800"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Engineering Deliverables */}
            <div className="pt-6 border-t border-gray-100">
              <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-gray-500 mb-4">
                Architecture & Engineering Deliverables
              </h4>
              <ul className="space-y-3">
                {activeCapability.deliverables.map((d, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-gray-700">
                    <CheckCircle2 className="w-4 h-4 text-uploom-500 shrink-0 mt-0.5" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Direct Action Link */}
            <div className="mt-8 pt-6 border-t border-gray-100 flex items-center justify-between">
              <span className="text-xs text-gray-500">
                Available for individual engagements or end-to-end delivery.
              </span>
              <button
                type="button"
                onClick={scrollToContact}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-uploom-700 hover:text-uploom-800 transition-colors group cursor-pointer"
              >
                <span>Discuss this requirement</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>

        {/* Clear Engagement Model Banner */}
        <GlideTile delay={0.2} yOffset={20}>
          <div className="p-8 sm:p-10 rounded-3xl bg-slate-900 text-white relative overflow-hidden">
            {/* Subtle turquoise glow behind */}
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-uploom-500/10 blur-3xl pointer-events-none" />

            <div className="max-w-3xl mb-8 relative z-10">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-uploom-400">
                Engagement Spectrum
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-2 mb-3">
                Built for businesses, startups, and institutions.
              </h3>
              <p className="text-sm sm:text-base text-gray-300 leading-relaxed">
                UpLoom welcomes engagements across every operational phase — whether you are building new custom software
                from scratch, seeking AI automation and voice agents, needing an automated receptionist, deploying a high-speed website,
                or looking for dependable engineering support to fix and improve existing systems.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 relative z-10">
              {projectEngagementTypes.map((type, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-white/5 border border-white/10 hover:border-uploom-400/50 hover:bg-white/10 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-uploom-400" />
                    <h4 className="text-sm font-bold text-white">{type.title}</h4>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    {type.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </GlideTile>
      </div>
    </section>
  );
};
