import type { Metadata } from 'next'

const SITE = 'https://poojakushwah.com'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: 'Pooja Kushwah · Senior Full Stack Engineer in Dubai',
    template: '%s · Pooja Kushwah',
  },
  description:
    'Pooja Kushwah, Senior Full Stack Engineer in Dubai, open to new roles. 7+ years shipping full-stack and AI products with React, Next.js, Node.js, Go and AWS.',
  keywords: [
    'Pooja Kushwah',
    'Pooja Kushwah portfolio',
    'Pooja Kushwah developer',
    'Pooja Kushwah Dubai',
    'Senior Full Stack Engineer Dubai',
    'Senior Software Engineer Dubai',
    'Full Stack Developer Dubai',
    'AI Engineer Dubai',
    'React developer',
    'Next.js developer',
    'Node.js engineer',
    'Macro Rides',
    'Livjaza engineer',
  ],
  authors: [{ name: 'Pooja Kushwah', url: SITE }],
  creator: 'Pooja Kushwah',
  publisher: 'Pooja Kushwah',
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Pooja Kushwah · Senior Full Stack Engineer in Dubai',
    description:
      'Give me a problem no one wants to touch. I will ship it. 7+ years, 5 companies, 1 startup co-founded, 500K+ users served.',
    url: SITE,
    siteName: 'Pooja Kushwah',
    locale: 'en_US',
    type: 'profile',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pooja Kushwah · Senior Full Stack Engineer in Dubai',
    description:
      'Give me a problem no one wants to touch. I will ship it. 7+ years, 5 companies, 1 startup co-founded, 500K+ users served.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
}

const personJsonLd = {
  '@type': 'Person',
  '@id': `${SITE}/#person`,
  name: 'Pooja Kushwah',
  url: SITE,
  image: `${SITE}/opengraph-image`,
  jobTitle: 'Senior Full Stack Engineer',
  description:
    'Senior Full Stack Engineer with 7+ years of full-stack and AI engineering across React, Next.js, Node.js, Go and AWS. Takes products from spec to production with full ownership.',
  address: { '@type': 'PostalAddress', addressLocality: 'Dubai', addressCountry: 'AE' },
  alumniOf: [
    { '@type': 'Organization', name: 'Livjaza' },
    { '@type': 'Organization', name: 'Macro Rides', url: 'https://macrorides.in' },
    { '@type': 'Organization', name: 'group.one' },
    { '@type': 'Organization', name: 'BRIDGEi2i Analytics Solutions' },
    { '@type': 'Organization', name: 'Amdocs' },
    { '@type': 'CollegeOrUniversity', name: 'Pune University' },
  ],
  knowsAbout: [
    'React', 'Next.js', 'TypeScript', 'Node.js', 'Go', 'Python',
    'AI engineering', 'LLM integration', 'Model Context Protocol',
    'PostgreSQL', 'AWS', 'System design', 'React Native',
    'Angular', 'Docker', 'Kubernetes',
  ],
  sameAs: [
    'https://www.linkedin.com/in/poojakushwah1402/',
    'https://github.com/PoojaKushwah1402',
    'https://www.instagram.com/poo_2510_/',
  ],
  email: 'mailto:pookus7790@gmail.com',
}

const websiteJsonLd = {
  '@type': 'WebSite',
  '@id': `${SITE}/#website`,
  name: 'Pooja Kushwah',
  url: SITE,
  description: 'Portfolio of Pooja Kushwah, Senior Full Stack Engineer in Dubai.',
}

const profileJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    websiteJsonLd,
    { '@type': 'ProfilePage', url: SITE, isPartOf: { '@id': websiteJsonLd['@id'] }, mainEntity: personJsonLd },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="still" suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/national-park.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body suppressHydrationWarning>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profileJsonLd) }} />
        {children}
        <script
          defer
          src="https://static.cloudflareinsights.com/beacon.min.js"
          data-cf-beacon='{"token": "9336930ea8cc4ac8947f622390f957ad"}'
        />
      </body>
    </html>
  )
}
