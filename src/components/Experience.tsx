import React, { useState } from 'react';
import { experienceData } from '../data/experience';
import { BlurGlideTitle } from './animations/BlurGlideTitle';
import { GlideTile } from './animations/GlideTile';
import { ChevronDown, CheckCircle2, TrendingUp, Building2, ShieldCheck } from 'lucide-react';

export const Experience: React.FC = () => {
  // All 3 enterprise systems expanded by default for immediate credibility
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'exp-01': true,
    'exp-02': true,
    'exp-03': true,
  });

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    experienceData.forEach((item) => (all[item.id] = true));
    setExpandedIds(all);
  };

  const collapseAll = () => {
    setExpandedIds({});
  };

  return (
    <section id="experience" className="py-24 sm:py-32 bg-white relative border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 sm:mb-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-uploom-700 bg-uploom-50 px-3 py-1 rounded-full mb-4">
              <Building2 className="w-3.5 h-3.5 text-uploom-600" />
              <span>Enterprise Track Record</span>
            </div>
            
            {/* Blurry Glide Section Title */}
            <BlurGlideTitle
              text="Systems built for industry & enterprise scale."
              className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950 leading-tight mb-4"
            />

            <p className="text-base sm:text-lg text-gray-600 leading-relaxed text-pretty">
              Mission-critical architectures engineered to solve high-volume operational bottlenecks,
              guarantee uptime SLAs, and modernize core corporate infrastructure.
            </p>
          </div>

          {/* Quick Toggle Controls */}
          <div className="mt-6 md:mt-0 flex items-center gap-3 text-xs font-mono shrink-0">
            <button
              type="button"
              onClick={expandAll}
              className="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-gray-300 text-gray-600 hover:text-gray-900 transition-colors"
            >
              Expand All
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="px-3 py-1.5 rounded-lg border border-gray-200 hover:border-gray-300 text-gray-600 hover:text-gray-900 transition-colors"
            >
              Collapse
            </button>
          </div>
        </div>

        {/* Systems Cards Timeline */}
        <div className="relative border-l border-gray-200 ml-2 sm:ml-8 md:ml-12 pl-4 sm:pl-10 space-y-10">
          {experienceData.map((item, idx) => {
            const isExpanded = !!expandedIds[item.id];

            return (
              <GlideTile key={item.id} delay={idx * 0.1} yOffset={24}>
                <div className="relative group">
                  {/* Timeline node dot */}
                  <span className="absolute -left-[23px] sm:-left-[47px] top-2 w-3.5 h-3.5 rounded-full bg-white border-2 border-uploom-500 shadow-sm group-hover:scale-125 transition-transform" />

                  <div className="p-6 sm:p-8 rounded-2xl bg-[#FAFAFB] border border-gray-200/90 hover:border-uploom-400 transition-all duration-200 hover:shadow-card">
                    {/* Top Bar: Sector and Scope */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-uploom-700 bg-uploom-50 px-2.5 py-0.5 rounded-md">
                          SYSTEM {item.number}
                        </span>
                        <span className="text-xs font-medium text-gray-700">
                          {item.sector}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-full">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Enterprise SLA Verified</span>
                      </div>
                    </div>

                    {/* Role Title */}
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-950 mb-3">
                      {item.role}
                    </h3>

                    {/* Summary */}
                    <p className="text-sm sm:text-base text-gray-600 leading-relaxed mb-6">
                      {item.summary}
                    </p>

                    {/* Impact Metrics Badges */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                      {item.metrics.map((metric, mIdx) => (
                        <div
                          key={mIdx}
                          className="p-3.5 rounded-xl bg-white border border-gray-200/80 flex items-center gap-3 shadow-xs"
                        >
                          <div className="w-8 h-8 rounded-lg bg-uploom-50 text-uploom-600 flex items-center justify-center shrink-0">
                            <TrendingUp className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="block text-[11px] font-mono text-gray-500 uppercase tracking-wider">
                              {metric.label}
                            </span>
                            <span className="font-mono text-base font-bold text-gray-950">
                              {metric.value}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Expandable Engineering Achievements */}
                    {isExpanded && (
                      <div className="pt-5 border-t border-gray-200/80 mb-6 space-y-3 animate-in fade-in duration-200">
                        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-gray-500 block mb-2">
                          Production Architecture & Measured Outcomes
                        </span>
                        {item.achievements.map((ach, achIdx) => (
                          <div key={achIdx} className="flex items-start gap-2.5 text-sm text-gray-700 leading-relaxed">
                            <CheckCircle2 className="w-4 h-4 text-uploom-500 shrink-0 mt-0.5" />
                            <span>{ach}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Bottom bar: Technologies & Toggle button */}
                    <div className="pt-4 border-t border-gray-200/60 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <span className="text-xs font-mono text-gray-400 mr-1">Architecture:</span>
                        {item.technologies.map((tech, tIdx) => (
                          <span
                            key={tIdx}
                            className="px-2.5 py-1 rounded-md text-xs font-mono bg-white border border-gray-200 text-gray-700"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleExpand(item.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-950 transition-colors cursor-pointer py-1"
                      >
                        <span>{isExpanded ? 'Hide Architecture' : 'View Architecture'}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180 text-uploom-600' : ''
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </GlideTile>
            );
          })}
        </div>
      </div>
    </section>
  );
};
