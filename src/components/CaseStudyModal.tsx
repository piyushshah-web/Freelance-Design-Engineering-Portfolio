import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Layers, X } from 'lucide-react';
import type { PortfolioProject, ServiceScopeId } from '../data/portfolio';

interface CaseStudyModalProps {
  project: PortfolioProject | null;
  onClose: () => void;
  onInquire: (scope: ServiceScopeId, projectTitle: string) => void;
}

export function CaseStudyModal({
  project,
  onClose,
  onInquire,
}: CaseStudyModalProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#FAF9F6] text-[#111111] border border-zinc-200 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-zinc-200 bg-[#FAF9F6]/95 px-6 py-4 backdrop-blur-xs">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 font-mono">
            <span>{project.client}</span>
            <span aria-hidden="true">·</span>
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{project.year}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{project.duration}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          <div className="space-y-3">
            <h2
              id="case-study-title"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#111111] text-balance"
            >
              {project.title}
            </h2>
            <p className="text-base text-zinc-600 leading-relaxed max-w-2xl">
              {project.summary}
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
            {imageFailed ? (
              <div className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-zinc-100 to-zinc-200 p-8 text-center">
                <Layers className="h-8 w-8 text-zinc-500" />
                <p className="font-display text-lg font-medium text-zinc-800">
                  {project.title}
                </p>
                <p className="text-xs text-zinc-500">{project.client}</p>
              </div>
            ) : (
              <img
                src={project.image}
                alt={`${project.title} showcase for ${project.client}`}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="aspect-[16/9] w-full object-cover"
              />
            )}
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-5 sm:p-6">
            <p className="text-xs font-medium text-zinc-500">Measured Outcome</p>
            <p className="mt-1.5 font-display text-lg sm:text-xl font-semibold text-[#111111] tabular-nums">
              {project.outcome}
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            <div className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111111]">
                The Challenge
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                {project.challenge}
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-base font-semibold text-[#111111]">
                Architecture & Craft
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                {project.solution}
              </p>
            </div>
          </div>

          <div className="border-t border-zinc-200 pt-6 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-3">
              <h3 className="text-xs font-medium text-zinc-500">
                Key Deliverables
              </h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {project.deliverables.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-sm text-zinc-800"
                  >
                    <Check className="h-4 w-4 shrink-0 text-[#2563EB]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onInquire(project.serviceScope, project.title)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
            >
              <span>Inquire About Similar Scope</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
