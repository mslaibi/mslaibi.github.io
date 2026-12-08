export type Discipline = {
  id: string
  name: string
  lede: string
  offerings: { name: string; detail: string }[]
}

export const disciplines: Discipline[] = [
  {
    id: 'ai',
    name: 'AI engineering',
    lede: 'Assistants, agents and AI features that are built around a real task, with clear limits and a way to check their work.',
    offerings: [
      { name: 'Custom AI agents', detail: 'Agents that use tools to complete a defined job.' },
      { name: 'AI assistant customisation', detail: 'Instructions, knowledge and tone tuned to your use.' },
      { name: 'AI application prototypes', detail: 'A working version to test an idea before committing.' },
      { name: 'Model integrations', detail: 'Connecting language models to your app or workflow.' },
      { name: 'Machine learning prototypes', detail: 'Small experiments to see what the data supports.' },
      { name: 'Prompt engineering', detail: 'Prompts written, tested and revised against examples.' },
      { name: 'Context engineering', detail: 'Deciding what a model sees, and when.' },
      { name: 'RAG systems', detail: 'Answers grounded in your own documents.' },
      { name: 'MCP integrations', detail: 'Giving AI tools structured access to your systems.' },
      { name: 'Skills and plugin configuration', detail: 'Reusable skills and plugins for AI assistants.' },
      { name: 'Claude Code customisation', detail: 'Commands, hooks, skills and settings for your repository.' },
      { name: 'AI workflow optimisation', detail: 'Making existing AI use faster, cheaper and more reliable.' },
    ],
  },
  {
    id: 'automation',
    name: 'Automation',
    lede: 'Repetitive work turned into something that runs on its own, and tells you when it needs a person.',
    offerings: [
      { name: 'Workflow automation', detail: 'Multi-step processes that run without manual hand-offs.' },
      { name: 'Productivity systems', detail: 'Setups that keep tasks, notes and files in order.' },
      { name: 'Custom scripts', detail: 'Small programs for one specific, recurring job.' },
      { name: 'API integrations', detail: 'Getting two services to share data reliably.' },
      { name: 'Automated reporting', detail: 'Reports that assemble themselves on a schedule.' },
      { name: 'Data processing', detail: 'Cleaning, converting and combining messy data.' },
      { name: 'Business process automation', detail: 'Mapping a process first, then automating the right parts.' },
    ],
  },
  {
    id: 'web',
    name: 'Web development',
    lede: 'Fast, accessible websites and web apps, designed with the same care as they are built.',
    offerings: [
      { name: 'Professional websites', detail: 'Sites that present you or your work clearly.' },
      { name: 'Personal portfolios', detail: 'A home for your work, built to be updated easily.' },
      { name: 'Landing pages', detail: 'One page, one goal, written and designed together.' },
      { name: 'Business websites', detail: 'Services, hours, contact and booking, done properly.' },
      { name: 'Interactive dashboards', detail: 'Data you can filter and read at a glance.' },
      { name: 'Front-end development', detail: 'React and TypeScript interfaces from a design or a brief.' },
      { name: 'Responsive web applications', detail: 'Apps that work on a phone as well as a desktop.' },
      { name: 'UI and UX design', detail: 'Layouts, flows and interface details.' },
      { name: 'Design systems', detail: 'Shared tokens and components that keep a product consistent.' },
      { name: 'Website optimisation', detail: 'Speed, accessibility and search basics, measured.' },
    ],
  },
  {
    id: 'roblox',
    name: 'Roblox development',
    lede: 'Systems, interfaces and worlds for Roblox experiences, scripted in Luau.',
    offerings: [
      { name: 'Luau scripting', detail: 'Clean, modular scripts that are easy to extend.' },
      { name: 'Game systems', detail: 'Inventories, currencies, saving and progression.' },
      { name: 'Gameplay mechanics', detail: 'Movement, combat, abilities and interactions.' },
      { name: 'Interface design', detail: 'Menus, HUDs and shops that read at a glance.' },
      { name: 'Map development', detail: 'Layouts and environments built for how players move.' },
      { name: 'VFX', detail: 'Particles and effects that support the action.' },
      { name: 'Animation', detail: 'Character and object animation.' },
      { name: 'Performance optimisation', detail: 'Finding and fixing what slows an experience down.' },
    ],
  },
  {
    id: 'creative',
    name: 'Creative',
    lede: 'Visual work for screens: 3D, graphics, thumbnails and edited video.',
    offerings: [
      { name: 'Blender modelling', detail: 'Models built for games, renders or the web.' },
      { name: '3D assets', detail: 'Props and objects ready to drop into a project.' },
      { name: 'Rendering', detail: 'Still images and turntables of 3D work.' },
      { name: 'Photoshop', detail: 'Editing, compositing and retouching.' },
      { name: 'Graphic design', detail: 'Layouts and graphics for screens and social posts.' },
      { name: 'Thumbnails and banners', detail: 'Images designed to be read at small sizes.' },
      { name: 'Video editing', detail: 'Cutting footage into something worth watching.' },
      { name: 'Motion graphics', detail: 'Animated titles, captions and transitions.' },
    ],
  },
  {
    id: 'technical',
    name: 'Technical help',
    lede: 'Setting up tools properly, and fixing them when they stop cooperating.',
    offerings: [
      { name: 'Development environment setup', detail: 'Editors, runtimes and tooling configured to work together.' },
      { name: 'Software troubleshooting', detail: 'Tracking down why something broke.' },
      { name: 'GitHub configuration', detail: 'Repositories, Actions, Pages and permissions.' },
      { name: 'Technical consulting', detail: 'A second opinion before you choose a direction.' },
      { name: 'Developer productivity', detail: 'Removing friction from how you work day to day.' },
    ],
  },
]

export type ServicePackage = {
  id: 'basic' | 'standard' | 'premium'
  name: string
  forWhat: string
  includes: string[]
}

export const packages: ServicePackage[] = [
  {
    id: 'basic',
    name: 'Basic',
    forWhat: 'For a small, well-defined piece of work: one page, one script, one fix.',
    includes: [
      'Essential functionality, nothing extra',
      'Deliverables agreed in writing before work starts',
      'One round of revisions',
    ],
  },
  {
    id: 'standard',
    name: 'Standard',
    forWhat: 'For a more complete project that needs custom functionality and some design work.',
    includes: [
      'Custom features built around your needs',
      'Design and refinement passes',
      'Testing across devices',
      'Two rounds of revisions',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    forWhat: 'For complex projects with several moving parts, integrations or AI features.',
    includes: [
      'Advanced features and third-party integrations',
      'Planning and architecture before building',
      'Extensive testing and refinement',
      'Revisions agreed as part of the scope',
      'Handover notes so you can maintain it',
    ],
  },
]

export const processSteps = [
  {
    name: 'Discovery',
    text: 'We talk through what you want to achieve, who it is for and what success looks like. I ask a lot of questions here.',
  },
  {
    name: 'Requirements',
    text: 'I write down what will be built, what will not, and what I need from you. You get a scope and a quote to agree before anything starts.',
  },
  {
    name: 'Design',
    text: 'For anything visual, I share layouts or a prototype first, so changes happen while they are still cheap.',
  },
  {
    name: 'Development',
    text: 'I build in small, working pieces and share progress as I go, rather than disappearing until the end.',
  },
  {
    name: 'Testing',
    text: 'I check the work against the agreed scope on real devices and fix what I find, including the things you would not think to test.',
  },
  {
    name: 'Delivery',
    text: 'You receive the finished work, the source files and short notes on how to use and update it.',
  },
]

export const faqs = [
  {
    q: 'What kind of projects do you take on?',
    a: 'AI agents and assistants, automations, websites and web apps, Roblox development, and creative work such as 3D, graphics and video. The services page lists each area in detail. If your idea doesn’t fit neatly into one, describe it anyway.',
  },
  {
    q: 'How much does a project cost?',
    a: 'Every project is quoted individually, because scope varies so much. Once I understand what you need, I send a written quote with the deliverables listed. There are no surprise costs: if the scope changes, we agree on it first.',
  },
  {
    q: 'How long will it take?',
    a: 'It depends on the size of the project and my availability at the time. I give you a timeline with the quote, and I only commit to dates I’m confident I can meet.',
  },
  {
    q: 'Are revisions included?',
    a: 'Yes. The number of revision rounds is part of the agreed scope, and the packages above give a starting point. Small fixes for things that don’t match the agreed scope are always included.',
  },
  {
    q: 'How will we communicate?',
    a: 'Email is the main channel, so decisions are written down. For larger projects we can agree on regular progress updates or calls.',
  },
  {
    q: 'What do you need from me to start?',
    a: 'A description of the goal, any content or brand material you already have, examples you like, and access to accounts the work touches. You don’t need a technical specification; working that out is part of the job.',
  },
  {
    q: 'How is the work delivered?',
    a: 'Usually as a GitHub repository or a set of files, plus a deployed version where that applies. You own what you pay for, and you get short notes on how to run, edit and update it.',
  },
  {
    q: 'Can you help after the project is finished?',
    a: 'Yes. What happens after delivery is agreed as part of the quote, including how bugs in my own work are handled. Ongoing updates, new features or maintenance can be arranged separately.',
  },
]

export const projectTypes = [
  'AI agent or assistant',
  'Automation',
  'Website or web app',
  'Roblox development',
  'Creative or 3D work',
  'Technical help',
  'Something else',
]

export const budgets = ['Not sure yet', 'Under $500 CAD', '$500 to $1,500 CAD', '$1,500 to $5,000 CAD', 'Over $5,000 CAD']

export const timelines = ['Flexible', 'Within a month', 'One to three months', 'More than three months', 'A specific date']
