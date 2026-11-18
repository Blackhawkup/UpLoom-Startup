import React from 'react';
import { BlurGlideTitle } from './animations/BlurGlideTitle';
import { TypewriterText } from './animations/TypewriterText';
import { GlideTile } from './animations/GlideTile';
import { Layers, Lightbulb, Target } from 'lucide-react';

export const About: React.FC = () => {
  const principles = [
    {
      number: '01',
      title: 'Engineering First',
      description: 'Thoughtful architecture, reliable systems and maintainable code.',
      icon: Layers,
      highlight: 'Rigorous engineering standards over rushed shortcuts.',
    },
    {
      number: '02',
      title: 'Practical Intelligence',
      description: 'Using AI and automation where they create genuine value.',
      icon: Lightbulb,
      highlight: 'Applied AI designed for deterministic utility, not hype.',
    },
    {
      number: '03',
      title: 'Built for Impact',
      description: 'Solutions designed around real requirements, users and outcomes.',
      icon: Target,
      highlight: 'Measurable operational improvements that compound over time.',
    },
  ];

  return (
    <section id="about" className="py-24 sm:py-32 bg-white relative border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mb-16 sm:mb-20">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-uploom-700 bg-uploom-50 px-3 py-1 rounded-full mb-4">
            <span>About UpLoom</span>
          </div>

          {/* Animated Blurry Glide Title */}
          <BlurGlideTitle
            text="Technology should solve real problems."
            className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950 leading-tight mb-8"
          />

          <div className="space-y-4 text-base sm:text-lg text-gray-600 leading-relaxed text-pretty">
            {/* Scroll-triggered Typing Text with Iridescent Gradient Cursor */}
            <div className="p-4 rounded-2xl bg-[#FAFAFB] border border-gray-200/70 mb-4">
              <TypewriterText
                text="UpLoom is a technology-focused engineering studio building intelligent digital solutions, automation engines, and bespoke software for businesses and organizations."
                className="font-medium text-gray-900 block"
                speedMs={16}
                delayMs={250}
              />
            </div>

            <p>
              We engineer full-cycle technology across <strong>custom software</strong>, operational <strong>management systems</strong>,
              modern <strong>websites</strong>, and <strong>workflow & email automation</strong> pipelines. In parallel, we build and deploy
              applied AI systems — including natural <strong>conversational voice agents</strong> and <strong>automated virtual receptionists</strong> that
              streamline customer interactions 24/7.
            </p>
            <p>
              Beyond greenfield builds, we actively partner with organizations to <strong>provide hands-on engineering support for existing solutions</strong>:
              troubleshooting defects, accelerating system throughput, refactoring databases, and modernizing legacy codebases into resilient production assets.
            </p>
          </div>
        </div>

        {/* Brand Philosophy: 3 Core Principles */}
        <div className="mt-12 pt-12 border-t border-gray-100">
          <div className="mb-8">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-gray-500">
              Our Principles
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {principles.map((p, idx) => {
              const Icon = p.icon;
              return (
                <GlideTile key={p.number} delay={idx * 0.12} yOffset={24}>
                  <div className="group relative p-8 rounded-2xl bg-[#FAFAFB] border border-gray-200/80 hover:border-uploom-400/80 transition-all duration-300 hover:shadow-card-hover h-full flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-6">
                        <span className="font-mono text-sm font-bold text-uploom-600">
                          {p.number}
                        </span>
                        <div className="w-10 h-10 rounded-xl bg-white border border-gray-200/80 flex items-center justify-center text-gray-700 group-hover:text-uploom-600 group-hover:border-uploom-200 transition-colors">
                          <Icon className="w-5 h-5" />
                        </div>
                      </div>

                      <h4 className="text-xl font-bold text-gray-950 mb-3 group-hover:text-uploom-900 transition-colors">
                        {p.title}
                      </h4>

                      <p className="text-sm sm:text-base text-gray-600 leading-relaxed mb-4">
                        {p.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-gray-200/60 mt-auto">
                      <span className="text-xs font-mono text-gray-500 block">
                        {p.highlight}
                      </span>
                    </div>
                  </div>
                </GlideTile>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
