export type ProjectTag = 'AI' | 'Automation' | 'Web' | 'Data' | 'Games' | 'Design' | 'Tools'

export type DataSource = 'simulated' | 'local' | 'none'

export type Project = {
  slug: string
  title: string
  kind: string
  year: string
  tags: ProjectTag[]
  summary: string
  overview: string[]
  features: string[]
  howItWorks: string[]
  technologies: string[]
  data: DataSource
  dataNote: string
  featured?: boolean
  hasDemo: boolean
  image: string | null
  imageAlt: string
}

export const projectTags: ProjectTag[] = ['AI', 'Automation', 'Web', 'Data', 'Games', 'Design', 'Tools']

export const projects: Project[] = [
  {
    slug: 'ai-command-center',
    title: 'AI Command Center',
    kind: 'Workflow operations console',
    year: '2026',
    tags: ['AI', 'Data'],
    featured: true,
    summary: 'A control room for AI workflows: queue runs, watch each step resolve, and keep an eye on cost and failures.',
    overview: [
      'Teams that put AI to work quickly end up with many small pipelines running at once: a support summariser here, a document classifier there. The hard part is rarely the model. It is knowing what is running, what failed and what it cost.',
      'This console treats each workflow run as a sequence of visible steps. You can launch runs, pause or cancel them, retry failures and filter the queue, while a log records every state change.',
    ],
    features: [
      'Launch any of five workflow templates and watch each step progress in real time',
      'Pause, resume, cancel and retry individual runs',
      'Filter the queue by status and inspect a run’s step-by-step timeline',
      'Running totals for tokens, estimated cost and failure rate, derived from the runs on screen',
      'An event log that records every state change',
    ],
    howItWorks: [
      'Runs are driven by a small state machine on a single timer. Each step has a seeded duration and failure chance, so the same template behaves consistently between visits.',
      'No language model is connected. Token counts and costs are simulated figures, labelled as such, and exist to show how the interface would report them.',
    ],
    technologies: ['React', 'TypeScript', 'CSS Modules', 'State machine', 'Seeded simulation'],
    data: 'simulated',
    dataNote: 'Simulated workflows. No AI model or external service is connected.',
    hasDemo: true,
    image: 'ai-command-center',
    imageAlt: 'AI Command Center demo showing a queue of workflow runs with step timelines and totals',
  },
  {
    slug: 'ai-agent-studio',
    title: 'AI Agent Studio',
    kind: 'Agent configuration interface',
    year: '2026',
    tags: ['AI'],
    featured: true,
    summary: 'Shape an AI agent’s role, instructions, tools and limits, then export a clean configuration file.',
    overview: [
      'Most of an agent’s behaviour is decided before it answers a single message: what it is for, what it may touch and where it must stop. This studio puts those decisions on one screen.',
      'Edit the agent on the left and the configuration updates live on the right. A checklist flags common gaps, such as tools without guardrails or instructions that are too vague to act on.',
    ],
    features: [
      'Role presets that fill in sensible starting instructions',
      'Tool permissions with per-tool approval settings',
      'Live JSON configuration with copy and download',
      'A review checklist that updates as you type',
      'A dry-run panel that shows which tools a message would likely involve, using transparent keyword rules',
    ],
    howItWorks: [
      'The configuration is plain, typed state rendered to JSON. Validation rules run on every change and explain what they check.',
      'The dry run does not call a model. It matches your test message against each enabled tool’s keywords and shows the rule that fired, which makes the limits of the simulation obvious.',
    ],
    technologies: ['React', 'TypeScript', 'JSON schema design', 'Prompt engineering', 'Blob downloads'],
    data: 'simulated',
    dataNote: 'Rule-based preview. No AI model is connected.',
    hasDemo: true,
    image: 'ai-agent-studio',
    imageAlt: 'AI Agent Studio demo with an agent configuration form beside its live JSON output',
  },
  {
    slug: 'automation-studio',
    title: 'Automation Studio',
    kind: 'Visual workflow builder',
    year: '2026',
    tags: ['Automation', 'Data'],
    featured: true,
    summary: 'Build a data pipeline from blocks on a canvas, connect them and run it against sample records.',
    overview: [
      'Automation is easiest to trust when you can see it. This builder lays a workflow out as connected blocks, and running it shows exactly what each block received and produced.',
      'Blocks can be dragged, wired together, configured and removed. The pipeline runs in the browser, in dependency order, against a sample dataset of orders.',
    ],
    features: [
      'Drag blocks on a canvas and connect outputs to inputs',
      'Filter, transform, sort, limit and summarise blocks, each with its own settings',
      'Run the graph and inspect the records at every step',
      'Cycle detection and clear errors for disconnected blocks',
      'Keyboard-accessible block list as an alternative to dragging',
    ],
    howItWorks: [
      'The workflow is a directed graph. Running it performs a topological sort, then passes each block’s output to the blocks connected after it.',
      'The engine is a pure TypeScript module with unit tests, separate from the canvas that draws it.',
    ],
    technologies: ['React', 'TypeScript', 'SVG', 'Pointer events', 'Graph algorithms', 'Vitest'],
    data: 'local',
    dataNote: 'Runs locally in your browser on a fictional sample dataset.',
    hasDemo: true,
    image: 'automation-studio',
    imageAlt: 'Automation Studio demo showing connected workflow blocks on a canvas with run results',
  },
  {
    slug: 'business-website',
    title: 'Business Website',
    kind: 'Small business site',
    year: '2026',
    tags: ['Web', 'Design'],
    summary: 'A complete website for a fictional bicycle workshop, with a service menu, opening hours and a booking request form.',
    overview: [
      'Small businesses need a website that answers three questions quickly: what do you do, when are you open and how do I book. This example is built around those questions.',
      'Halden & Rowe is a fictional workshop invented for this demonstration. The site has its own identity, a filterable service list, live open/closed status and a validated booking form.',
    ],
    features: [
      'Distinct brand identity separate from this portfolio',
      'Service list filtered by category, with prices for the fictional business',
      'Open or closed status calculated from the visitor’s local time',
      'Booking request form with validation and a confirmation summary',
      'Responsive layout that works inside a narrow frame or full screen',
    ],
    howItWorks: [
      'The site is a self-contained component with its own styles, so it can be dropped into any page or exported as a standalone site.',
      'The booking form validates input and shows a summary. It does not send anything, because the business is fictional.',
    ],
    technologies: ['React', 'TypeScript', 'CSS Modules', 'Responsive design', 'Form validation'],
    data: 'none',
    dataNote: 'Fictional business. The booking form does not send data anywhere.',
    hasDemo: true,
    image: 'business-website',
    imageAlt: 'Homepage of the fictional Halden & Rowe bicycle workshop website',
  },
  {
    slug: 'roblox-ui-showcase',
    title: 'Roblox UI Showcase',
    kind: 'Game interface concepts',
    year: '2026',
    tags: ['Games', 'Design'],
    summary: 'Inventory, shop, health and quest interfaces of the kind used in Roblox experiences, rebuilt as interactive web prototypes.',
    overview: [
      'Game interfaces have to be readable in a split second, in the middle of the action. These prototypes explore that brief across four common screens.',
      'They are built for the web so they can be tried here. The same layouts and state rules translate directly into Roblox Studio interfaces driven by Luau.',
    ],
    features: [
      'Inventory grid with item selection, details and equip state',
      'Shop with a currency balance, purchase checks and feedback',
      'Health and stamina bars that respond to damage, healing and sprinting',
      'Quest tracker with progress that completes as objectives are met',
      'Full keyboard support across all panels',
    ],
    howItWorks: [
      'Each panel is driven by a small reducer, the same way the logic would be split into ModuleScripts in a Roblox project.',
      'These are web prototypes, not running inside the Roblox engine.',
    ],
    technologies: ['React', 'TypeScript', 'CSS', 'Game UI design', 'Luau patterns'],
    data: 'none',
    dataNote: 'Interface prototypes. Items and currency are fictional.',
    hasDemo: true,
    image: 'roblox-ui-showcase',
    imageAlt: 'Game interface prototypes showing an inventory grid and status bars',
  },
  {
    slug: 'analytics-dashboard',
    title: 'Analytics Dashboard',
    kind: 'Interactive data visualisation',
    year: '2026',
    tags: ['Data', 'Web'],
    summary: 'Filter a year of simulated sales by region, channel and period, and read the result in charts that respond as you go.',
    overview: [
      'A dashboard is only useful if it answers a follow-up question without a meeting. This one lets you narrow the data down and read the answer immediately.',
      'Every number on screen is calculated from the same simulated dataset, so totals, charts and the table always agree with each other.',
    ],
    features: [
      'Filters for period, region and channel that update everything at once',
      'Revenue trend with a hover readout, drawn in SVG',
      'Breakdown by product category',
      'Sortable table of the underlying monthly figures',
      'Summary figures compared with the previous period',
    ],
    howItWorks: [
      'A seeded generator produces the same twelve months of orders on every visit. Filtering and aggregation are pure functions covered by tests.',
      'Charts are hand-built SVG rather than a charting library, which keeps the page light.',
    ],
    technologies: ['React', 'TypeScript', 'SVG', 'Data aggregation', 'Vitest'],
    data: 'simulated',
    dataNote: 'Simulated sales data generated in your browser.',
    hasDemo: true,
    image: 'analytics-dashboard',
    imageAlt: 'Analytics dashboard with a revenue trend chart, category breakdown and filters',
  },
  {
    slug: 'developer-toolkit',
    title: 'Developer Toolkit',
    kind: 'Browser-based utilities',
    year: '2026',
    tags: ['Tools'],
    summary: 'Seven everyday developer utilities that run entirely in the browser: JSON, encoding, tokens, hashes, patterns, time and colour.',
    overview: [
      'Small utilities get used constantly, and pasting sensitive data into random websites is a bad habit. Everything here runs locally; nothing you type leaves the page.',
      'Each tool does one job well, explains errors plainly and copies results with one click.',
    ],
    features: [
      'JSON formatter and validator with error positions',
      'Base64 and URL encoding in both directions, with Unicode support',
      'JWT decoder that reads the header and payload without verifying the signature',
      'SHA-1, SHA-256 and SHA-512 hashing with the Web Crypto API',
      'Regular expression tester with live match highlighting',
      'Unix timestamp converter',
      'WCAG colour contrast checker',
    ],
    howItWorks: [
      'Every tool is a pure function with tests, wrapped in a small interface. Hashing uses the browser’s built-in SubtleCrypto.',
      'The JWT tool only decodes. It says clearly that it cannot verify a signature.',
    ],
    technologies: ['TypeScript', 'Web Crypto API', 'React', 'Vitest'],
    data: 'local',
    dataNote: 'Runs locally. Nothing you enter is sent anywhere.',
    hasDemo: true,
    image: 'developer-toolkit',
    imageAlt: 'Developer Toolkit showing the JSON formatter with formatted output',
  },
  {
    slug: 'design-gallery',
    title: 'Digital Design Gallery',
    kind: 'Interface and graphic studies',
    year: '2026',
    tags: ['Design'],
    summary: 'Four interactive design studies: a type specimen, a generative poster, a colour system and a motion study.',
    overview: [
      'Design skill shows best in small, finished pieces. Each study here explores one idea and lets you change the parameters yourself.',
      'Everything is drawn live with CSS and SVG, so what you see is the real output rather than a picture of it.',
    ],
    features: [
      'Type specimen exploring the weight and width axes of a variable font',
      'Generative poster with a seed you can change, reproduce and download as SVG',
      'Colour scale generator in OKLCH with contrast ratings',
      'Easing study comparing motion curves side by side',
    ],
    howItWorks: [
      'The poster uses a seeded random generator, so a seed always produces the same composition.',
      'The colour scales are computed in OKLCH for perceptually even steps, then converted to sRGB for contrast checks.',
    ],
    technologies: ['SVG', 'CSS', 'Variable fonts', 'OKLCH colour', 'TypeScript'],
    data: 'local',
    dataNote: 'Generated locally in your browser.',
    hasDemo: true,
    image: 'design-gallery',
    imageAlt: 'Generative poster study from the Digital Design Gallery',
  },
  {
    slug: 'this-portfolio',
    title: 'This Portfolio',
    kind: 'Personal website',
    year: '2026',
    tags: ['Web', 'Design'],
    summary: 'The site you are reading: designed and built from scratch, pre-rendered for speed and deployed to GitHub Pages.',
    overview: [
      'A portfolio is also a sample of work. This one was designed around a single typeface, a quiet palette and a few deliberate moments of motion.',
      'Pages are rendered to static HTML at build time, so they load fast and read well without JavaScript, then become interactive in the browser.',
    ],
    features: [
      'Static pre-rendering of every page with client-side navigation after load',
      'View transitions between pages where the browser supports them',
      'Filterable project index with cursor-following previews',
      'Email-based inquiry form that explains exactly what it does',
      'Reduced-motion support throughout',
    ],
    howItWorks: [
      'Built with React and Vite. A small custom router replaces a routing library, and a build script renders each route to HTML.',
      'Project screenshots are captured automatically from the live demonstrations with Playwright.',
    ],
    technologies: ['React', 'TypeScript', 'Vite', 'Playwright', 'GitHub Actions', 'GitHub Pages'],
    data: 'none',
    dataNote: 'Live site.',
    hasDemo: false,
    image: 'this-portfolio',
    imageAlt: 'Homepage of this portfolio, with the name Mohammad Slaibi set in large type',
  },
]

export const findProject = (slug: string) => projects.find((project) => project.slug === slug)

export const featuredProjects = projects.filter((project) => project.featured)
