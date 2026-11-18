import React from 'react';
import { WeavingCanvas } from './WeavingCanvas';
import { BlurGlideTitle } from './animations/BlurGlideTitle';
import { TypewriterText } from './animations/TypewriterText';
import { GlideTile } from './animations/GlideTile';
import { ArrowRight, Code, ShieldCheck, Sparkles } from 'lucide-react';

export const Hero: React.FC = () => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const headerOffset = 76;
      const elementPosition = el.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({ top: offsetPosition, behavior: 'smooth' });
    }
  };

  return (
    <section
      id="home"
      className="relative min-h-[680px] lg:min-h-[820px] lg:max-h-[950px] flex flex-col justify-center pt-28 pb-16 overflow-hidden max-w-full bg-gradient-to-b from-[#FFFFFF] via-[#FAFBFC] to-[#FFFFFF]"
    >
      {/* Background Interactive Weaving Canvas */}
      <div className="absolute inset-0 z-0 opacity-80 pointer-events-auto overflow-hidden max-w-full">
        <WeavingCanvas />
      </div>

      {/* Subtle Background Grid */}
      <div className="absolute inset-0 bg-grid-tech opacity-30 z-0 pointer-events-none overflow-hidden max-w-full" />

      {/* Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full my-auto">
        <div className="max-w-4xl">
          {/* Tagline Pill */}
          <GlideTile delay={0.05} yOffset={10}>
            <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-white/95 border border-gray-200/90 shadow-sm backdrop-blur-sm mb-6 text-xs sm:text-sm font-medium text-gray-800 max-w-full">
              <span className="flex h-2 w-2 rounded-full bg-uploom-500 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-uploom-400 opacity-75" />
              </span>
              <span className="font-mono text-[10px] sm:text-xs uppercase tracking-wider text-gray-500 font-semibold shrink-0 hidden sm:inline">
                Brand Positioning
              </span>
              <span className="text-gray-300 hidden sm:inline">|</span>
              <span className="text-gray-700 font-medium text-xs sm:text-sm">
                Weaving smart solutions into real-world impact.
              </span>
            </div>
          </GlideTile>

          {/* Main Headline with Blur Glide Animation */}
          <BlurGlideTitle
            text="Engineering ideas into real-world solutions."
            as="h1"
            className="text-3xl sm:text-5xl lg:text-7xl font-bold tracking-tight text-gray-950 leading-[1.1] mb-6"
            delay={0.15}
          />

          {/* Supporting Copy with Typewriter Effect */}
          <div className="text-base sm:text-xl lg:text-2xl text-gray-600 font-normal leading-relaxed mb-8 sm:mb-10 max-w-2xl text-pretty min-h-[3.5em]">
            <TypewriterText
              text="From custom software, management systems, and modern websites to AI voice agents, automated receptionists, and workflow automation — UpLoom transforms complex challenges into practical, scalable technology."
              speedMs={14}
              delayMs={350}
            />
          </div>

          {/* Call to Actions */}
          <GlideTile delay={0.4} yOffset={16}>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 mb-12 sm:mb-16">
              <button
                type="button"
                onClick={() => scrollTo('projects')}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-semibold text-slate-950 bg-uploom-500 hover:bg-uploom-400 active:scale-95 transition-all duration-200 rounded-full shadow-[0_4px_16px_-2px_rgba(0,209,178,0.4)] hover:shadow-[0_6px_22px_-2px_rgba(0,209,178,0.55)] cursor-pointer"
              >
                <span>Explore Our Work</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => scrollTo('contact')}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-medium text-gray-800 bg-white/90 hover:bg-gray-50 border border-gray-200/90 active:scale-95 transition-all duration-200 rounded-full shadow-sm hover:border-gray-300 cursor-pointer"
              >
                <span>Let's Build Something</span>
              </button>
            </div>
          </GlideTile>

          {/* Credible Engineering Telemetry Strip */}
          <GlideTile delay={0.5} yOffset={20}>
            <div className="pt-8 border-t border-gray-200/80 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-gray-500 mb-1">
                  <Code className="w-3.5 h-3.5 text-uploom-600" />
                  <span>Custom Engineering</span>
                </div>
                <p className="text-sm font-semibold text-gray-900">Software & Management Systems</p>
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-gray-500 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-uploom-600" />
                  <span>Voice & AI</span>
                </div>
                <p className="text-sm font-semibold text-gray-900">Voice Agents & Receptionists</p>
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-gray-500 mb-1">
                  <span className="w-2 h-2 rounded-full bg-uploom-500" />
                  <span>Automation</span>
                </div>
                <p className="text-sm font-semibold text-gray-900">Workflows & Email Automation</p>
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-gray-500 mb-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-uploom-600" />
                  <span>Web & Support</span>
                </div>
                <p className="text-sm font-semibold text-gray-900">Modern Websites & System Support</p>
              </div>
            </div>
          </GlideTile>
        </div>
      </div>
    </section>
  );
};
