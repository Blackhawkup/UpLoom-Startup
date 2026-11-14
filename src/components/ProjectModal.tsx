import React, { useEffect } from 'react';
import { ProjectItem } from '../types';
import {
  X,
  ExternalLink,
  CheckCircle2,
  FileText,
  Video,
  Award,
  Layers,
  Code2,
} from 'lucide-react';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (project) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'auto';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl border border-gray-200 shadow-2xl p-6 sm:p-10 text-gray-900 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-full text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-uploom-500"
          aria-label="Close Project Details"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Top Header */}
        <div className="mb-6 pr-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs font-bold text-uploom-700 bg-uploom-50 px-2.5 py-0.5 rounded-md">
              PROJECT {project.number}
            </span>
            <span className="text-xs font-mono text-gray-500">
              {project.category}
            </span>
          </div>
          <h2 id="modal-project-title" className="text-2xl sm:text-3xl font-bold text-gray-950">
            {project.title}
          </h2>
          <p className="text-sm sm:text-base text-gray-600 mt-2 font-medium">
            {project.tagline}
          </p>
        </div>

        {/* System Architecture Flow Banner */}
        {project.architectureSummary && (
          <div className="p-4 rounded-xl bg-slate-900 text-gray-200 font-mono text-xs mb-8 border border-slate-800">
            <div className="flex items-center gap-2 text-uploom-400 font-bold mb-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>SYSTEM ARCHITECTURE TOPOLOGY</span>
            </div>
            <div className="text-gray-300 break-words leading-relaxed">
              {project.architectureSummary}
            </div>
          </div>
        )}

        {/* Problem vs Solution Split */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
          <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200/80">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-rose-600 block mb-2">
              The Engineering Challenge
            </span>
            <p className="text-sm text-gray-700 leading-relaxed">
              {project.problem}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-uploom-50/60 border border-uploom-200/70">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-uploom-800 block mb-2">
              Engineered Solution
            </span>
            <p className="text-sm text-gray-700 leading-relaxed">
              {project.solution}
            </p>
          </div>
        </div>

        {/* Engineering Highlights */}
        <div className="mb-8">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-gray-500 mb-4 flex items-center gap-2">
            <Code2 className="w-4 h-4 text-uploom-600" />
            <span>Key Engineering Achievements</span>
          </h3>
          <ul className="space-y-3">
            {project.engineeringHighlights.map((highlight, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-gray-700">
                <CheckCircle2 className="w-4 h-4 text-uploom-500 shrink-0 mt-0.5" />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Technologies */}
        <div className="mb-8 pt-6 border-t border-gray-100">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
            Technologies & Tools
          </h3>
          <div className="flex flex-wrap gap-2">
            {project.technologies.map((t, idx) => (
              <span
                key={idx}
                className="px-3 py-1 text-xs font-mono rounded-lg bg-gray-100 text-gray-800 border border-gray-200"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Verified Links */}
        {project.links && project.links.length > 0 && (
          <div className="pt-6 border-t border-gray-100 flex flex-wrap items-center gap-3">
            {project.links.map((link, idx) => {
              let Icon = ExternalLink;
              if (link.type === 'demo') Icon = Video;
              if (link.type === 'paper') Icon = FileText;
              if (link.type === 'certificate') Icon = Award;

              const isLive = link.type === 'live';

              return (
                <a
                  key={idx}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all ${
                    isLive
                      ? 'bg-uploom-500 text-slate-950 hover:bg-uploom-400 shadow-sm'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-800 border border-gray-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
