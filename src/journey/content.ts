export const person = {
  name: 'Pooja Kushwah',
  role: 'Senior Full Stack Engineer',
  trait: 'Product-minded, full ownership',
  open: 'Open to new roles',
  place: 'Dubai, UAE',
  timeZone: 'Asia/Dubai',
  currently: [
    'reachable. always. especially for the complex problems.',
    'building, breaking, fixing, shipping.',
    "open to what's next.",
    'owning products end to end, spec to prod.',
    'turning AI demos into production systems.',
    'always up for a coffee and a good chat.',
    'probably planning the next trek.',
  ],
  line: ['Give me a problem no one wants to touch.', "I'll ship it."],
}

export const stats = [
  { value: '7+', label: 'years shipping' },
  { value: '5', label: 'companies' },
  { value: '14x', label: 'faster page loads' },
  { value: '500K+', label: 'users served' },
]

export const nav = [
  { label: 'The receipts', id: 'work' },
  { label: 'My story', id: 'about' },
  { label: 'The toolkit', id: 'stack' },
  { label: 'Off the clock', id: 'play' },
  { label: 'Say hi', id: 'contact' },
]

export interface Company {
  id: string
  name: string
  role: string
  dates: string
  year: number
  place: string
  stat: string
  note: string
  logo: string
  art: { src: string; alt: string }
  summary: string
  did: string[]
  tech: string[]
}

/** Oldest first: the order you pass them on the road. */
export const road: Company[] = [
  {
    id: 'amdocs',
    name: 'Amdocs',
    role: 'Associate Software Engineer',
    dates: 'Aug 2019 → May 2021',
    year: 2019,
    place: 'India',
    stat: '2019',
    note: 'where it started',
    logo: 'amdocs.png',
    art: { src: 'amdocs.webp', alt: 'Poster of a phone mast sending signals over a small town, with a phone bill in front' },
    summary: 'Cloud-native telecom platforms for global enterprise clients. Where the foundations were laid.',
    did: [
      'Built React frontends and Node.js backend services for telecom platforms',
      'Shipped features across billing, CRM and service orchestration',
      'Enterprise-grade delivery for global clients, first years of production discipline',
    ],
    tech: ['React', 'Node.js', 'Express', 'CRM', 'Telecom'],
  },
  {
    id: 'bridgei2i',
    name: 'BRIDGEi2i',
    role: 'Software Engineer',
    dates: 'May 2021 → Apr 2022',
    year: 2021,
    place: 'India',
    stat: 'Analytics',
    note: 'now part of Accenture',
    logo: 'bridgei2i.jpg',
    art: { src: 'bridge.webp', alt: 'Poster of a bridge whose arch is a bar chart with data points' },
    summary: 'Data-heavy dashboards and interactive visualisations for enterprise clients.',
    did: [
      'Role-based dashboards and interactive D3.js visualisations',
      'Analytics pipelines with permission-driven data access',
    ],
    tech: ['React', 'D3.js', 'Node.js', 'Docker', 'Kubernetes'],
  },
  {
    id: 'group-one',
    name: 'group.one',
    role: 'Software Engineer',
    dates: 'Apr 2022 → Dec 2024',
    year: 2022,
    place: 'Europe',
    stat: '500K+',
    note: 'users across Europe',
    logo: 'groupone.png',
    art: { src: 'group.webp', alt: 'Poster of a European street where the shop front is an online shop' },
    summary: 'AI-powered website builder and e-commerce serving European markets at scale.',
    did: [
      'React, TypeScript + Node.js webshop for 500K+ users across Europe',
      'LLM APIs + Model Context Protocol (MCP) for context-aware AI, in prod',
      'Payments (Stripe, PayPal), inventory, tax engine, automation',
      'Zero-bug release cycle with TDD; grew Jest coverage to 90%',
    ],
    tech: ['React', 'TypeScript', 'Node.js', 'Stripe', 'MCP'],
  },
  {
    id: 'macro-rides',
    name: 'Macro Rides',
    role: 'Co-founder & CTO',
    dates: 'Sep 2024 → Feb 2025',
    year: 2024,
    place: 'Delhi',
    stat: '0 → 1',
    note: 'built from absolute zero',
    logo: 'macrorides.jpg',
    art: { src: 'macro.webp', alt: 'Poster of an e-rickshaw driving past India Gate in Delhi to a pickup pin' },
    summary: 'India-focused e-rickshaw ride-hailing, built and shipped from absolute zero.',
    did: [
      'Full MVP: React Native rider + driver apps, Next.js landing page, Node.js / PostgreSQL',
      'Real-time WebSocket dispatch, Redis caching, deployed on AWS',
      'Delhi Mobility Intelligence, a public dashboard on real transit data',
      'Cashfree, Maps API, SMS OTP; validated with real riders before any funding',
    ],
    tech: ['React Native', 'Next.js', 'Node.js', 'PostgreSQL', 'Docker'],
  },
  {
    id: 'livjaza',
    name: 'Livjaza',
    role: 'Senior Full Stack Engineer',
    dates: 'Jan 2026 → Nov 2026',
    year: 2026,
    place: 'Dubai',
    stat: '<500ms',
    note: '7-8s → <500ms',
    logo: 'livjaza.svg',
    art: { src: 'livjaza.webp', alt: 'Poster of a holiday villa with a pool in front of the Dubai skyline' },
    summary: 'A property and channel-management platform, rebuilt for speed and AI.',
    did: [
      'Cut page load from 7-8s to under 500ms via SSR, code splitting, profiling',
      'AI property search: LLM APIs into an Angular SSR frontend',
      'ForumPay crypto payments alongside the existing gateway; AWS + Azure infra with Docker',
      'iCal sync across OTAs, with conflict resolution and real-time availability',
      'Observability across services with Sentry, Prometheus and Grafana: errors, alerts, performance',
    ],
    tech: ['Angular', 'TypeScript', 'Go', 'Python', 'AWS', 'Docker'],
  },
]

export const about = {
  title: ['I build what', 'engineers', 'avoid.'],
  text: "Slow pages, payments, products that don't exist yet. I take the hard part and own it until real people are using it.",
}

export const pins = [
  { fact: 'Top 5 of 200+ companies', note: 'ELITE React.js Challenge' },
  { fact: 'GSF Founders Academy', note: '2026 cohort' },
  { fact: 'DPIIT-recognised startup', note: 'Macro Rides, Amity incubator' },
  { fact: 'AI in my daily work', note: 'Claude Code and Cursor, in the loop' },
]

export type MapSymbolName = 'peak' | 'road' | 'sun' | 'signal' | 'water' | 'pine'

export const toolkit: {
  title: [string, string]
  groups: { name: string; symbol: MapSymbolName; tools: string[] }[]
  strengths: { name: string; note: string }[]
} = {
  title: ['Lead. Architect.', 'Ship.'],
  groups: [
    { name: 'Frontend', symbol: 'peak', tools: ['React', 'Next.js', 'Angular', 'TypeScript', 'Redux', 'Zustand', 'TanStack Query', 'React Native'] },
    { name: 'Backend', symbol: 'road', tools: ['Node.js', 'Express', 'NestJS', 'Django', 'Go', 'GraphQL', 'WebSockets'] },
    {
      name: 'AI / LLMs',
      symbol: 'sun',
      tools: ['LLMs', 'RAG', 'LangChain', 'MCP', 'Hugging Face', 'Transformers', 'OpenAI', 'Gemini', 'Ollama', 'PyTorch', 'TensorFlow', 'AI/ML pipelines', 'Vector DBs', 'Pinecone', 'Notebooks', 'Anaconda', 'Claude Code', 'Cursor'],
    },
    { name: 'Data viz', symbol: 'signal', tools: ['D3.js', 'Recharts', 'Chart.js', 'Mapbox GL', 'H3.js', 'Real-time'] },
    { name: 'Databases', symbol: 'water', tools: ['PostgreSQL', 'MongoDB', 'Redis', 'MySQL', 'DynamoDB', 'CockroachDB', 'Pinecone'] },
    { name: 'Cloud / DevOps', symbol: 'pine', tools: ['AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD'] },
  ],
  strengths: [
    { name: '0 → 1 product', note: 'MVP to real users, no funding needed first' },
    { name: 'Engineering leadership', note: 'direction, standards, delivery' },
    { name: 'System architecture', note: 'design end-to-end, own the calls' },
    { name: 'AI in production', note: 'LLMs + MCP shipped, not demoed' },
    { name: 'Speed', note: '7-8s → <500ms; rapid prototyping' },
    { name: 'Full ownership', note: 'architecture through to deployment' },
  ],
}

export const play = {
  title: ["Who I am when I'm", 'not shipping.'],
  text: 'Turns out I have a whole personality outside the terminal.',
}

export interface Photo {
  id: string
  title: string
  headline: string
  tags: string
  story: string
  /** Share of the row in percent, px it hangs below its neighbours, height per width, and the spot to keep in view. */
  hang: { width: number; drop: number; tall: number; focus?: string }
}

export const photos: Photo[] = [
  {
    id: 'outdoors',
    title: 'Outdoors',
    headline: 'Happiest at altitude',
    tags: 'trekking · hiking · the hills',
    story: 'Give me a trail, some altitude and zero signal. The higher and colder it gets, the happier I am. Most of my best thinking happens somewhere on a climb, far from a keyboard.',
    hang: { width: 26, drop: 0, tall: 1.09, focus: '36% 50%' },
  },
  {
    id: 'dog',
    title: 'Dog mom',
    headline: 'Certified dog mom',
    tags: 'animal lover · veggie',
    story: "Full-time animal lover, certified dog mom. It's also exactly why I'm vegetarian: it is very hard to eat something you would much rather cuddle. Every dog I meet is my new best friend.",
    hang: { width: 19, drop: 42, tall: 1.06 },
  },
  {
    id: 'adventure',
    title: 'Adventure',
    headline: 'If it has a waiver, yes',
    tags: 'skydive · bungee · coasters',
    story: 'If it needs a signed waiver, sign me up. Skydiving, bungee, roller coasters, the whole menu. The three seconds of pure freefall are worth every second of the queue.',
    hang: { width: 22.5, drop: 8, tall: 1.1, focus: '78% 50%' },
  },
  {
    id: 'water',
    title: 'Water',
    headline: 'Happiest underwater',
    tags: 'swim · dive · water sports',
    story: 'Anything involving water and a slight chance of chaos gets a yes. Scuba, jet skis, swimming until my arms give up. The ocean is the one place my phone truly cannot follow me.',
    hang: { width: 18.5, drop: 64, tall: 1.14, focus: '74% 50%' },
  },
  {
    id: 'explore',
    title: 'Explore',
    headline: 'Always somewhere new',
    tags: '11 countries · zero plans',
    story: 'Eleven countries in and counting, usually with no plan at all. I travel to get pleasantly lost, wander into valleys like this one, and come back with stories nobody asked for.',
    hang: { width: 18.5, drop: 46, tall: 1.2 },
  },
  {
    id: 'workout',
    title: 'Workout',
    headline: 'Strong, not sorry',
    tags: 'gym · lifting · reps',
    story: 'Lifting heavy things and putting them back down, on repeat. It clears my head better than coffee ever could, and carrying all the groceries in one trip is the real prize.',
    hang: { width: 24.5, drop: 0, tall: 0.98, focus: '78% 50%' },
  },
  {
    id: 'games',
    title: 'Games',
    headline: 'Competitive to a fault',
    tags: 'badminton · horse riding · shooting',
    story: 'Competitive to a fault, and not sorry about it. Badminton, basketball, horse riding, target shooting, whatever gets everyone off the couch. I play everything, and I play to win.',
    hang: { width: 20, drop: 70, tall: 1.08, focus: '20% 50%' },
  },
  {
    id: 'drives',
    title: 'Long drives',
    headline: 'Windows down',
    tags: 'long drives · green routes',
    story: 'An open green road, a good playlist, and hours of going nowhere in particular. Windows down through forest routes like this one is genuinely my happiest place on four wheels.',
    hang: { width: 22.5, drop: 22, tall: 1.04 },
  },
  {
    id: 'foodie',
    title: 'Foodie',
    headline: 'Always hungry',
    tags: 'pizza · pasta · street food',
    story: 'Half the reason I travel at all. Proper Italian pizza, fresh pasta, street food from carts with questionable hygiene and incredible flavour. I will try absolutely everything once.',
    hang: { width: 23, drop: 12, tall: 1 },
  },
  {
    id: 'binge',
    title: 'Binge',
    headline: 'One more episode',
    tags: 'shows · snacks · 2am',
    story: "The other kind of marathon. Snacks in position, lights off, and 'just one more episode' negotiated well past 2am. I will finish a whole season before I admit I was tired.",
    hang: { width: 18.5, drop: 58, tall: 1.16 },
  },
  {
    id: 'parties',
    title: 'Parties',
    headline: 'Last one off the floor',
    tags: 'parties · dancing · loud music',
    story: "Good people, loud music, and a dance floor. I'm reliably the one shouting 'one more song' until the lights come on. Work hard, dance harder, no exceptions.",
    hang: { width: 26, drop: 0, tall: 0.94 },
  },
  {
    id: 'recharge',
    title: 'Recharge',
    headline: 'Professional napper',
    tags: 'sleep · blanket · reset',
    story: 'And when all of that stops? This is me. Wrapped in a blanket, glasses on, judging the world quietly. I sleep like it is a competitive sport and I am going for gold.',
    hang: { width: 18.5, drop: 38, tall: 1.22, focus: '50% 66%' },
  },
]

export type ContactName = 'LinkedIn' | 'GitHub' | 'Instagram' | 'Email'

const links: { name: ContactName; handle: string; href: string }[] = [
  { name: 'LinkedIn', handle: 'poojakushwah1402', href: 'https://www.linkedin.com/in/poojakushwah1402/' },
  { name: 'GitHub', handle: 'PoojaKushwah1402', href: 'https://github.com/PoojaKushwah1402' },
  { name: 'Instagram', handle: '@poo_2510_', href: 'https://www.instagram.com/poo_2510_/' },
  { name: 'Email', handle: 'pookus7790@gmail.com', href: 'mailto:pookus7790@gmail.com' },
]

export const contact = {
  title: 'Say hi.',
  ask: 'Got a hard problem, a product that needs an owner, or a team that needs someone to lead from spec to production?',
  headline: "I'm open to what's next.",
  text: "Let's talk. Or just a good coffee and a chat. I'm in.",
  open: 'Open to new opportunities, coffee chats welcome too',
  form: {
    title: 'Quick message',
    by: 'Pooja · usually replies same day',
    message: 'Type your message here...',
    email: 'Your email, so I can reply',
  },
  links,
  footer: '© 2026 Pooja Kushwah · Dubai, UAE',
}
