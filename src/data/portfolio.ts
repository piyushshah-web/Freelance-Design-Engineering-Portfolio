export type ProjectCategory =
  | 'All Work'
  | 'Product Design'
  | 'Web Engineering'
  | 'Design Systems';

export type ServiceScopeId =
  | 'product-design'
  | 'design-system'
  | 'web-engineering'
  | 'advisory'
  | 'other';

export interface PortfolioProject {
  id: string;
  title: string;
  client: string;
  category: Exclude<ProjectCategory, 'All Work'>;
  serviceScope: ServiceScopeId;
  year: string;
  duration: string;
  outcome: string;
  summary: string;
  challenge: string;
  solution: string;
  deliverables: string[];
  image: string;
  aspectClass: string;
  featured?: boolean;
}

export interface ServiceOffering {
  number: string;
  id: ServiceScopeId;
  title: string;
  shortLabel: string;
  description: string;
  timeline: string;
  investment: string;
  deliverables: string[];
}

export interface ClientTestimonial {
  quote: string;
  author: string;
  role: string;
  company: string;
  projectRef: string;
}

export interface ProcessStage {
  number: string;
  title: string;
  summary: string;
  cadence: string;
}

export const HERO_IMAGE =
  '/src/assets/images/hero_freelancer_studio_1797250099729.jpg';

export const PROJECTS: PortfolioProject[] = [
  {
    id: 'meridian-treasury',
    title: 'Meridian Treasury Workspace',
    client: 'Meridian Financial',
    category: 'Product Design',
    serviceScope: 'product-design',
    year: '2026',
    duration: '10 Weeks',
    outcome: '+42% weekly active CFO workflows within 90 days of launch',
    summary:
      'Redesigned a multi-currency liquidity and cash-flow workbench for finance teams managing $50M–$500M in operating reserves.',
    challenge:
      'Finance controllers spent up to four hours each Monday reconciling multi-bank CSV exports across disconnected legacy tabs.',
    solution:
      'Unified real-time liquidity ratios, cash-flow forecasting, and sweep approvals into a keyboard-navigable workspace with strict tabular typography.',
    deliverables: [
      'UX Research & Workflow Audit',
      'Interactive Figma Prototype',
      'React & TypeScript Component Specs',
      'Accessibility QA (WCAG AA)',
    ],
    image: '/src/assets/images/project_fintech_ledger_1797250100227.jpg',
    aspectClass: 'aspect-[16/9]',
    featured: true,
  },
  {
    id: 'aethera-botanicals',
    title: 'Aethera Editorial Storefront',
    client: 'Aethera Botanicals',
    category: 'Web Engineering',
    serviceScope: 'web-engineering',
    year: '2026',
    duration: '6 Weeks',
    outcome: '+31% checkout completion & 1.1s Largest Contentful Paint',
    summary:
      'Built a fast, editorial headless commerce experience combining monograph storytelling with frictionless shade and regimen selection.',
    challenge:
      'Heavy scripts and cluttered product grids pushed mobile bounce rates above 58% during seasonal collection drops.',
    solution:
      'Engineered an image-first storefront with optimistic cart state, crisp typographic hierarchy, and zero layout shift across mobile and tablet.',
    deliverables: [
      'Visual Direction & Storefront UI',
      'React + TypeScript Frontend',
      'Performance & Core Web Vitals Tuning',
    ],
    image: '/src/assets/images/project_botanical_commerce_1797250100522.jpg',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'kinetix-audio-system',
    title: 'REF-1 Modular Design System',
    client: 'Kinetix Audio Labs',
    category: 'Design Systems',
    serviceScope: 'design-system',
    year: '2025',
    duration: '8 Weeks',
    outcome: '3.2x faster feature shipping across 4 engineering squads',
    summary:
      'Architected a dual-surface token system and 48 accessible React primitives built for high-density audio mastering software.',
    challenge:
      'Desktop and web engineering teams maintained conflicting button, slider, and waveform controls, causing visual drift every release.',
    solution:
      'Created semantic design tokens, strict keyboard focus contracts, and documented Storybook-ready React components in TypeScript.',
    deliverables: [
      'Multi-Theme Token Architecture',
      '48 Production React Components',
      'Figma Variable Library & Docs',
    ],
    image: '/src/assets/images/project_audio_synth_1797250100817.jpg',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'atelier-monograph',
    title: 'The Architect’s Monograph',
    client: 'Kovacs & Partners Architecture',
    category: 'Web Engineering',
    serviceScope: 'web-engineering',
    year: '2025',
    duration: '5 Weeks',
    outcome: '+140% qualified institutional RFP inquiries in 6 months',
    summary:
      'Designed and shipped a museum-grade digital archive for an international civic and residential architecture practice.',
    challenge:
      'Their previous portfolio hid 18 years of built work inside slow PDF brochures that failed to convert museum and municipal boards.',
    solution:
      'Crafted an asymmetric editorial index with instant project filtering, full-bleed elevation photography, and structured inquiry routing.',
    deliverables: [
      'Editorial Art Direction',
      'Custom Responsive Grid & Lightbox',
      'CMS Schema & Inquiry Workflow',
    ],
    image: '/src/assets/images/project_architecture_archive_1797250101062.jpg',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'solis-grid-telemetry',
    title: 'Solis Grid Portfolio Monitor',
    client: 'Solis Clean Energy',
    category: 'Product Design',
    serviceScope: 'product-design',
    year: '2026',
    duration: '9 Weeks',
    outcome: 'Reduced operator triage time from 14 minutes to 90 seconds',
    summary:
      'Designed an executive asset-health and regional generation console tracking 4.2 GW of solar, wind, and geothermal capacity.',
    challenge:
      'Asset managers struggled to compare regional capacity factors alongside quarterly maintenance alerts without exporting spreadsheets.',
    solution:
      'Paired clean geographic capacity mapping with aligned tabular telemetry tables and instant regional drill-down drawers.',
    deliverables: [
      'Information Architecture',
      'Data Visualization Spec',
      'Interactive Prototype & Handoff',
    ],
    image: '/src/assets/images/project_climate_telemetry_1797250101935.jpg',
    aspectClass: 'aspect-[16/9]',
    featured: true,
  },
];

export const SERVICES: ServiceOffering[] = [
  {
    number: '01.',
    id: 'product-design',
    title: 'Product & Interface Design',
    shortLabel: 'Product Design',
    description:
      'End-to-end UX architecture, interactive prototyping, and production-ready interface design for SaaS products, fintech tools, and 0-to-1 launches.',
    timeline: '3–6 weeks',
    investment: 'From $6,500',
    deliverables: [
      'User flows & wireframes',
      'High-fidelity UI & prototypes',
      'Developer handoff specs',
    ],
  },
  {
    number: '02.',
    id: 'design-system',
    title: 'Design Systems & Component Libraries',
    shortLabel: 'Design System',
    description:
      'Scalable Figma variable architectures paired with accessible React + TypeScript primitives so your engineering team ships consistently.',
    timeline: '4–8 weeks',
    investment: 'From $8,500',
    deliverables: [
      'Token & typography scale',
      'Accessible React primitives',
      'Usage guidelines & audit',
    ],
  },
  {
    number: '03.',
    id: 'web-engineering',
    title: 'Marketing Sites & Web Applications',
    shortLabel: 'Web Engineering',
    description:
      'Editorial websites, interactive showcases, and custom React web apps built with disciplined performance, clean semantics, and zero bloat.',
    timeline: '4–10 weeks',
    investment: 'From $9,500',
    deliverables: [
      'Art direction & copy structure',
      'Production React + Tailwind build',
      'SEO & Core Web Vitals optimization',
    ],
  },
];

export const TESTIMONIALS: ClientTestimonial[] = [
  {
    quote:
      'Before working with Forma & Code, our treasury onboarding took three live walkthroughs to explain. They restructured the entire workspace in ten weeks, and weekly active CFO workflows jumped 42% in the first quarter.',
    author: 'Marcus Halvorsen',
    role: 'VP of Product',
    company: 'Meridian Financial',
    projectRef: 'Meridian Treasury Workspace',
  },
  {
    quote:
      'Forma & Code bridges design taste and production React fluency better than any partner we have hired. Their component library unified four squads and cut our UI review cycles in half.',
    author: 'Claire Deschamps',
    role: 'Head of Engineering',
    company: 'Kinetix Audio Labs',
    projectRef: 'REF-1 Modular Design System',
  },
];

export const PROCESS_STAGES: ProcessStage[] = [
  {
    number: '01.',
    title: 'Scope & Technical Alignment',
    summary:
      'A focused 45-minute kickoff to define business goals, user constraints, success metrics, and exact deliverables—followed by a fixed-scope proposal within 48 hours.',
    cadence: 'Days 1–3',
  },
  {
    number: '02.',
    title: 'Weekly Design & Build Sprints',
    summary:
      'Async Loom walkthroughs every Wednesday and live interactive previews every Friday, so stakeholders review real software and flows instead of static slide decks.',
    cadence: 'Weekly Cycles',
  },
  {
    number: '03.',
    title: 'Clean Handoff & Launch',
    summary:
      'Documented Figma tokens, typed React components, accessibility verification, and two weeks of post-launch engineering support included as standard.',
    cadence: 'Final Week + 14 Days',
  },
];
