import { useState } from 'react';
import { ArrowUpRight, Layers } from 'lucide-react';
import type { PortfolioProject } from '../data/portfolio';

interface ProjectCardProps {
  project: PortfolioProject;
  isWide?: boolean;
  onSelect: (project: PortfolioProject) => void;
}

export function ProjectCard({
  project,
  isWide = false,
  onSelect,
}: ProjectCardProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article
      className={`group rounded-2xl border border-zinc-200 bg-white overflow-hidden transition-colors hover:border-zinc-300 ${
        isWide ? 'md:col-span-2' : 'md:col-span-1'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(project)}
        className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
      >
        <div
          className={`relative overflow-hidden bg-zinc-100 ${
            isWide ? 'aspect-[16/9] md:aspect-[21/9]' : 'aspect-[4/3]'
          }`}
        >
          {imageFailed ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-100 to-zinc-200 p-6 text-center">
              <Layers className="h-7 w-7 text-zinc-500" />
              <span className="font-display text-base font-medium text-zinc-800">
                {project.title}
              </span>
            </div>
          ) : (
            <img
              src={project.image}
              alt={`${project.title} preview for ${project.client}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
            />
          )}
        </div>

        <div className="p-6 sm:p-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 font-mono">
              <span>{project.client}</span>
              <span aria-hidden="true">·</span>
              <span>{project.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{project.year}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{project.duration}</span>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] whitespace-nowrap shrink-0">
              <span>View Case Study</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </div>

          <h3 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#111111] text-balance">
            {project.title}
          </h3>

          <p className="text-sm sm:text-[15px] text-zinc-600 leading-relaxed max-w-2xl">
            {project.summary}
          </p>

          <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-4">
            <p className="text-xs sm:text-sm font-medium text-[#111111] tabular-nums">
              {project.outcome}
            </p>
          </div>
        </div>
      </button>
    </article>
  );
}
