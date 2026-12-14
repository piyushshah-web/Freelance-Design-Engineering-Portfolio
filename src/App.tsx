import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Check, Layers } from 'lucide-react';
import {
  HERO_IMAGE,
  PROCESS_STAGES,
  PROJECTS,
  SERVICES,
  TESTIMONIALS,
  type PortfolioProject,
  type ProjectCategory,
  type ServiceScopeId,
} from './data/portfolio';
import { ProjectCard } from './components/ProjectCard';
import { CaseStudyModal } from './components/CaseStudyModal';
import { ContactSection } from './components/ContactSection';
import { BrandLogoMark } from './components/BrandLogo';
import { AdminInboxModal } from './components/AdminInboxModal';
import { GoogleFormModal } from './components/GoogleFormModal';
import {
  INQUIRY_STORAGE_KEY,
  loadSavedInquiries,
  persistSavedInquiries,
  type DeliveryStatus,
  type SavedInquiry,
} from './lib/inquiries';

const CATEGORIES: ProjectCategory[] = [
  'All Work',
  'Product Design',
  'Web Engineering',
  'Design Systems',
];

const MARQUEE_PHRASES = [
  'selected works',
  'product design',
  'design systems',
  'web engineering',
  'direct collaboration',
];

export default function App() {
  const [activeCategory, setActiveCategory] =
    useState<ProjectCategory>('All Work');
  const [selectedProject, setSelectedProject] =
    useState<PortfolioProject | null>(null);
  const [selectedScope, setSelectedScope] =
    useState<ServiceScopeId>('product-design');
  const [prefillNote, setPrefillNote] = useState('');
  const [prefillVersion, setPrefillVersion] = useState(0);
  const [heroImageFailed, setHeroImageFailed] = useState(false);
  const [adminInboxOpen, setAdminInboxOpen] = useState(false);
  const [adminSessionToken, setAdminSessionToken] = useState<string | null>(
    null,
  );
  const [googleFormOpen, setGoogleFormOpen] = useState(false);
  const [savedInquiries, setSavedInquiries] = useState<SavedInquiry[]>(() =>
    loadSavedInquiries(),
  );

  const handleInquirySaved = (inquiry: SavedInquiry) => {
    setSavedInquiries((prev) => {
      const next = [inquiry, ...prev].slice(0, 5);
      persistSavedInquiries(next);
      return next;
    });
  };

  const handleInquiryStatusUpdated = (
    inquiryId: string,
    status: DeliveryStatus,
  ) => {
    setSavedInquiries((prev) => {
      const next = prev.map((item) =>
        item.id === inquiryId ? { ...item, deliveryStatus: status } : item,
      );
      persistSavedInquiries(next);
      return next;
    });
  };

  const handleClearSavedInquiries = () => {
    setSavedInquiries([]);
    try {
      window.localStorage.removeItem(INQUIRY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#admin') {
        setAdminInboxOpen(true);
      }
    };
    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  const filteredProjects =
    activeCategory === 'All Work'
      ? PROJECTS
      : PROJECTS.filter((project) => project.category === activeCategory);

  const scrollToContact = (scope?: ServiceScopeId, note?: string) => {
    if (scope) {
      setSelectedScope(scope);
    }
    if (note) {
      setPrefillNote(note);
      setPrefillVersion((v) => v + 1);
    }
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleModalInquire = (
    scope: ServiceScopeId,
    projectTitle: string,
  ) => {
    setSelectedProject(null);
    scrollToContact(
      scope,
      `Interested in a similar engagement to "${projectTitle}". Here is what we are looking to build: `,
    );
  };

  return (
    <div id="top" className="min-h-screen bg-[#FAF9F6] text-[#111111]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#FAF9F6]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6 sm:px-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#111111] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            <BrandLogoMark className="h-7 w-7 shrink-0" />
            <span>Forma &amp; Code</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600"
          >
            <a
              href="#work"
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Work
            </a>
            <a
              href="#services"
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Services
            </a>
            <a
              href="#process"
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Process
            </a>
            <a
              href="#contact"
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
            <button
              type="button"
              onClick={() => setGoogleFormOpen(true)}
              className="hover:text-[#111111] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Google Form
            </button>
          </nav>

          <button
            type="button"
            onClick={() => scrollToContact()}
            className="inline-flex items-center justify-center rounded-lg bg-[#111111] px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
          >
            Start a Project
          </button>
        </div>
      </header>

      <main>
        {/* Split-Screen Hero + Full-Width KPI Strip */}
        <section className="mx-auto max-w-[1200px] px-6 sm:px-8 pt-12 pb-16 sm:pt-16 sm:pb-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-8 py-1">
              <div className="space-y-5">
                <p className="text-sm font-medium text-zinc-600">
                  Forma &amp; Code · Product Design &amp; Frontend Engineering
                </p>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-tight leading-[1.06] text-[#111111] text-balance">
                  Designing and shipping calm, conversion-ready digital products.
                </h1>

                <p className="max-w-xl text-base sm:text-lg text-zinc-600 leading-relaxed">
                  Forma &amp; Code partners directly with founders and product
                  teams to turn ambiguous workflows into sharp interfaces,
                  resilient design systems, and production React codebases—without
                  agency layers.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToContact()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  <span>Book a Discovery Call</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
                <a
                  href="#work"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-medium text-[#111111] transition-colors hover:border-zinc-400 hover:bg-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  <span>Explore Selected Work</span>
                  <ArrowDownRight className="h-4 w-4 text-zinc-500" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] sm:min-h-[380px] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100">
                {heroImageFailed ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-zinc-100 to-zinc-200 p-8 text-center">
                    <Layers className="h-8 w-8 text-zinc-500" />
                    <p className="font-display text-lg font-medium text-zinc-800">
                      Forma &amp; Code
                    </p>
                  </div>
                ) : (
                  <img
                    src={HERO_IMAGE}
                    alt="Forma & Code studio desk reviewing product interface flows"
                    referrerPolicy="no-referrer"
                    decoding="async"
                    fetchPriority="high"
                    onError={() => setHeroImageFailed(true)}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
            </div>
          </div>

          {/* 4-column KPI strip below the split */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-zinc-200 pt-8 lg:grid-cols-4">
            <div className="space-y-1">
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#111111] tabular-nums">
                10+
              </p>
              <p className="text-xs sm:text-sm text-zinc-600">
                Products & Design Systems Shipped
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#111111] tabular-nums">
                1 Year
              </p>
              <p className="text-xs sm:text-sm text-zinc-600">
                Design & Frontend Engineering
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#111111] tabular-nums">
                94%
              </p>
              <p className="text-xs sm:text-sm text-zinc-600">
                Multi-Quarter Client Retention
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-display text-2xl sm:text-3xl font-semibold text-[#2563EB] tabular-nums">
                2026
              </p>
              <p className="text-xs sm:text-sm text-zinc-600">
                Next Booking Window Open
              </p>
            </div>
          </div>
        </section>

        {/* Subtle Editorial Marquee Divider */}
        <div
          aria-hidden="true"
          className="border-y border-zinc-200 bg-white py-3.5 overflow-hidden select-none"
        >
          <div className="flex w-max animate-editorial-marquee gap-8 text-xs font-mono text-zinc-500">
            {[...Array(4)].map((_, loopIdx) => (
              <div key={loopIdx} className="flex items-center gap-8 shrink-0">
                {MARQUEE_PHRASES.map((phrase) => (
                  <span
                    key={`${loopIdx}-${phrase}`}
                    className="flex items-center gap-8 whitespace-nowrap"
                  >
                    <span>{phrase}</span>
                    <span className="text-zinc-300">·</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Selected Work Bento Grid */}
        <section
          id="work"
          className="mx-auto max-w-[1200px] px-6 sm:px-8 py-20 sm:py-24"
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="space-y-2">
              <p className="text-sm font-medium text-[#2563EB]">
                Selected Work
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] text-balance">
                Recent client engagements & outcomes.
              </h2>
            </div>

            {/* Interactive Segmented Filter Bar */}
            <div
              role="group"
              aria-label="Filter projects by discipline"
              className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1"
            >
              {CATEGORIES.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    aria-pressed={isActive}
                    className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                      isActive
                        ? 'bg-[#111111] text-white'
                        : 'text-zinc-600 hover:text-[#111111] hover:bg-zinc-100'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                isWide={activeCategory === 'All Work' && Boolean(project.featured)}
                onSelect={setSelectedProject}
              />
            ))}
          </div>
        </section>

        {/* Services & Adjacent Client Testimonials */}
        <section
          id="services"
          className="border-t border-zinc-200 bg-white py-20 sm:py-24"
        >
          <div className="mx-auto max-w-[1200px] px-6 sm:px-8 space-y-16">
            <div className="max-w-2xl space-y-3">
              <p className="text-sm font-medium text-[#2563EB]">
                Freelance Services
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] text-balance">
                Focused engagements tailored to ship high-impact work.
              </h2>
              <p className="text-base text-zinc-600 leading-relaxed">
                Every engagement at Forma &amp; Code is fixed-scope or
                milestone-based, led directly from first wireframe through
                merged pull request.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {SERVICES.map((service) => (
                <div
                  key={service.id}
                  className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-[#FAF9F6] p-7 space-y-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-4 border-b border-zinc-200 pb-4">
                      <span className="font-mono text-xs text-zinc-500 tabular-nums">
                        {service.timeline}
                      </span>
                      <span className="font-mono text-xs font-medium text-[#111111] tabular-nums">
                        {service.investment}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-semibold tracking-tight text-[#111111]">
                      {service.number} {service.title}
                    </h3>

                    <p className="text-sm text-zinc-600 leading-relaxed">
                      {service.description}
                    </p>

                    <ul className="space-y-2 pt-2">
                      {service.deliverables.map((item) => (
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
                    onClick={() =>
                      scrollToContact(
                        service.id,
                        `Looking to engage on ${service.title} (${service.timeline}). `,
                      )
                    }
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-[#111111] transition-colors hover:border-[#2563EB] hover:bg-[#2563EB] hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                  >
                    <span>Select Scope</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Adjacent Attributable Testimonials (Claim-to-Proof Adjacency) */}
            <div className="border-t border-zinc-200 pt-14 grid gap-8 md:grid-cols-2">
              {TESTIMONIALS.map((testimonial) => (
                <figure
                  key={testimonial.author}
                  className="rounded-2xl border border-zinc-200 bg-[#FAF9F6] p-7 flex flex-col justify-between gap-6"
                >
                  <blockquote className="text-base text-[#111111] leading-relaxed">
                    “{testimonial.quote}”
                  </blockquote>
                  <figcaption className="border-t border-zinc-200 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-semibold text-sm text-[#111111]">
                        {testimonial.author}
                      </p>
                      <p className="text-zinc-600">
                        {testimonial.role}, {testimonial.company}
                      </p>
                    </div>
                    <span className="font-mono text-zinc-500">
                      {testimonial.projectRef}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Collaboration Process Section */}
        <section
          id="process"
          className="border-t border-zinc-200 bg-[#FAF9F6] py-20 sm:py-24"
        >
          <div className="mx-auto max-w-[1200px] px-6 sm:px-8 space-y-12">
            <div className="max-w-2xl space-y-3">
              <p className="text-sm font-medium text-[#2563EB]">
                How We Work
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] text-balance">
                Predictable cadence from brief to production launch.
              </h2>
            </div>

            <div className="grid gap-8 md:grid-cols-3 border-t border-zinc-200 pt-10">
              {PROCESS_STAGES.map((stage) => (
                <div key={stage.number} className="space-y-3">
                  <p className="font-mono text-xs text-zinc-500 tabular-nums">
                    {stage.cadence}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#111111]">
                    {stage.number} {stage.title}
                  </h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    {stage.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Contact & Project Brief Section */}
        <ContactSection
          selectedScope={selectedScope}
          onSelectScope={setSelectedScope}
          prefillNote={prefillNote}
          prefillVersion={prefillVersion}
          savedInquiries={savedInquiries}
          onInquirySaved={handleInquirySaved}
          onInquiryStatusUpdated={handleInquiryStatusUpdated}
          onClearSavedInquiries={handleClearSavedInquiries}
        />
      </main>

      <footer className="border-t border-zinc-200 bg-[#FAF9F6] py-10">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 text-xs text-zinc-500">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 font-display text-sm font-semibold text-[#111111]">
              <BrandLogoMark className="h-5 w-5 shrink-0" />
              <span>Forma &amp; Code</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>© 2026 Forma &amp; Code · Made by Piyush</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <a
              href="#work"
              className="hover:text-[#111111] transition-colors whitespace-nowrap"
            >
              Work
            </a>
            <a
              href="#services"
              className="hover:text-[#111111] transition-colors whitespace-nowrap"
            >
              Services
            </a>
            <a
              href="#contact"
              className="hover:text-[#111111] transition-colors whitespace-nowrap"
            >
              Contact
            </a>
            <button
              type="button"
              onClick={() => setAdminInboxOpen(true)}
              className="hover:text-[#111111] transition-colors whitespace-nowrap cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>
      </footer>

      <CaseStudyModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onInquire={handleModalInquire}
      />

      <AdminInboxModal
        isOpen={adminInboxOpen}
        onClose={() => setAdminInboxOpen(false)}
        sessionToken={adminSessionToken}
        onSessionTokenChange={setAdminSessionToken}
      />

      <GoogleFormModal
        isOpen={googleFormOpen}
        onClose={() => setGoogleFormOpen(false)}
        defaultScope={selectedScope}
        onInquirySaved={handleInquirySaved}
        onInquiryStatusUpdated={handleInquiryStatusUpdated}
      />
    </div>
  );
}
