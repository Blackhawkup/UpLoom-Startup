import React, { useState } from 'react';
import { projectsData } from '../data/projects';
import { ProjectItem } from '../types';
import { ProjectModal } from './ProjectModal';
import { BlurGlideTitle } from './animations/BlurGlideTitle';
import { GlideTile } from './animations/GlideTile';
import {
  VoiceInterruptionVisual,
  SqlScribeVisual,
  AloeVisual,
} from './ProjectVisuals';
import {
  ExternalLink,
  Layers,
  ArrowUpRight,
  Cpu,
  MapPin,
  Bot,
  Chrome,
  Terminal,
  Users,
} from 'lucide-react';

export const FeaturedProjects: React.FC = () => {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);

  const featuredProjects = projectsData.filter((p) => p.featured);
  const standardProjects = projectsData.filter((p) => !p.featured);

  const getVisualComponent = (type: string) => {
    switch (type) {
      case 'voice':
        return <VoiceInterruptionVisual />;
      case 'sql':
        return <SqlScribeVisual />;
      case 'middleware':
        return <AloeVisual />;
      default:
        return null;
    }
  };

  const getCategoryIcon = (visualType: string) => {
    switch (visualType) {
      case 'pricing':
        return <MapPin className="w-4 h-4 text-uploom-600" />;
      case 'pipeline':
        return <Bot className="w-4 h-4 text-uploom-600" />;
      case 'extension':
        return <Chrome className="w-4 h-4 text-uploom-600" />;
      case 'infrastructure':
        return <Terminal className="w-4 h-4 text-uploom-600" />;
      case 'recruitment':
        return <Users className="w-4 h-4 text-uploom-600" />;
      default:
        return <Cpu className="w-4 h-4 text-uploom-600" />;
    }
  };

  return (
    <section id="projects" className="py-24 sm:py-32 bg-[#FAFBFC] relative border-t border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header with Swiss Architectural Tag */}
        <div className="max-w-3xl mb-16 sm:mb-20">
          <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-uploom-700 bg-uploom-50 px-3 py-1 rounded-full mb-4">
            <span>04 / Selected Work & Architecture</span>
          </div>

          {/* Animated Blurry Glide Title */}
          <BlurGlideTitle
            text="Selected work & systems engineered end to end."
            className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-950 leading-tight mb-4"
          />

          <p className="text-base sm:text-lg text-gray-600 leading-relaxed text-pretty">
            A curated portfolio of production software systems, intelligent agent architectures,
            machine learning pipelines, and high-performance infrastructure.
          </p>
        </div>

        {/* Part 1: Three Prominent Featured Showcase Cards */}
        <div className="mb-20">
          <div className="flex items-center justify-between mb-8 pb-3 border-b border-gray-200">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-gray-500">
              Featured Systems Architecture
            </h3>
            <span className="text-xs font-mono text-gray-400">01 - 03</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-x-8 gap-y-8 lg:gap-y-0">
            {featuredProjects.map((project, idx) => (
              <GlideTile
                key={project.id}
                delay={idx * 0.1}
                yOffset={20}
                className="h-full min-w-0 lg:row-span-7 lg:grid lg:grid-cols-[minmax(0,1fr)] lg:grid-rows-subgrid"
              >
                <div className="group relative flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)] lg:grid-rows-subgrid lg:row-span-7 h-full min-w-0 rounded-3xl bg-white border border-gray-200/90 p-6 sm:p-8 hover:border-uploom-400 transition-all duration-300 hover:shadow-card-hover">
                  {/* Top metadata */}
                  <div className="flex items-center justify-between gap-2 mb-4 min-w-0">
                    <span className="font-mono text-xs font-bold text-uploom-700 bg-uploom-50 px-2.5 py-0.5 rounded-md shrink-0">
                      PROJECT {project.number}
                    </span>
                    <span className="text-xs font-mono text-gray-500 truncate">
                      {project.category.split('/')[0]}
                    </span>
                  </div>

                  {/* Title */}
                  <h4 className="text-xl sm:text-2xl font-bold text-gray-950 mb-2 group-hover:text-uploom-900 transition-colors min-w-0">
                    {project.title}
                  </h4>

                  {/* Tagline / Description */}
                  <p className="text-sm text-gray-600 leading-relaxed mb-6 min-w-0">
                    {project.description}
                  </p>

                  {/* Technical Visual Representation */}
                  <div className="mb-6 min-w-0">
                    {getVisualComponent(project.visualType)}
                  </div>

                  {/* Engineering Highlights preview */}
                  <div className="space-y-2 mb-6">
                    {project.engineeringHighlights.slice(0, 2).map((h, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-gray-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-uploom-500 shrink-0 mt-1.5" />
                        <span className="line-clamp-2">{h}</span>
                      </div>
                    ))}
                  </div>

                  {/* Technology Tags */}
                  <div className="flex flex-wrap content-start gap-1.5 mb-6">
                    {project.technologies.slice(0, 4).map((tech, tIdx) => (
                      <span
                        key={tIdx}
                        className="px-2.5 py-1 text-[11px] font-mono rounded bg-gray-50 text-gray-700 border border-gray-200 h-fit"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  {/* Card Actions */}
                  <div className="pt-4 border-t border-gray-100 flex items-center justify-between mt-auto">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-900 hover:text-uploom-700 transition-colors cursor-pointer py-1"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Deep Dive Architecture</span>
                    </button>

                    {project.links && project.links.length > 0 && (
                      <a
                        href={project.links[0].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-uploom-700 hover:text-uploom-800"
                        title={project.links[0].label}
                      >
                        <span>{project.links[0].label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </GlideTile>
            ))}
          </div>
        </div>

        {/* Part 2: Remaining Five Compact Editorial Projects */}
        <div>
          <div className="flex items-center justify-between mb-8 pb-3 border-b border-gray-200">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-gray-500">
              Specialized Engineering & Research Initiatives
            </h3>
            <span className="text-xs font-mono text-gray-400">04 - 08</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {standardProjects.map((project, idx) => (
              <GlideTile key={project.id} delay={idx * 0.08} yOffset={16}>
                <div className="group p-6 rounded-2xl bg-white border border-gray-200 hover:border-uploom-300 transition-all duration-200 flex flex-col justify-between h-full hover:shadow-card">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-gray-400">
                          {project.number}
                        </span>
                        {getCategoryIcon(project.visualType)}
                        <span className="text-xs font-mono text-gray-500 truncate max-w-[170px]">
                          {project.category}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedProject(project)}
                        className="text-gray-400 hover:text-uploom-600 transition-colors cursor-pointer p-1"
                        title="Inspect Architecture"
                      >
                        <Layers className="w-4 h-4" />
                      </button>
                    </div>

                    <h4 className="text-lg font-bold text-gray-950 mb-2 group-hover:text-uploom-800 transition-colors">
                      {project.title}
                    </h4>

                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-4 line-clamp-3">
                      {project.description}
                    </p>

                    <div className="space-y-1.5 mb-4">
                      {project.engineeringHighlights.slice(0, 2).map((h, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-gray-600">
                          <span className="w-1 h-1 rounded-full bg-uploom-500 shrink-0 mt-1.5" />
                          <span className="line-clamp-1">{h}</span>
                        </div>
                      ))}
                    </div>

                    {/* Tech stack */}
                    <div className="flex flex-wrap gap-1 mb-4">
                      {project.technologies.slice(0, 3).map((tech, tIdx) => (
                        <span
                          key={tIdx}
                          className="px-2 py-0.5 text-[10px] font-mono rounded bg-gray-50 text-gray-600 border border-gray-200"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between mt-auto">
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="text-xs font-semibold text-gray-700 hover:text-uploom-700 transition-colors cursor-pointer"
                    >
                      View Specs
                    </button>

                    {project.links && project.links.length > 0 && (
                      <a
                        href={project.links[0].url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-uploom-700 hover:text-uploom-800"
                      >
                        <span>{project.links[0].label}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </GlideTile>
            ))}
          </div>
        </div>
      </div>

      {/* Deep-Dive Project Modal */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
      />
    </section>
  );
};
