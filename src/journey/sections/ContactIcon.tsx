import type { ContactName } from '../content'

const SHAPES: Record<ContactName, string> = {
  LinkedIn: 'M5 9.5V19M5 5v.01M10 19V9.5M10 13.5c0-2.4 1.7-4 4-4s4 1.5 4 4.2V19',
  GitHub: 'M9 20v-3.2c-3.8 1-4.6-1.8-6-2.3M15 20.5v-3.4c0-1-.1-1.5-.6-2 2.7-.3 5-1.4 5-5.2 0-1.2-.4-2.2-1.2-3 .2-.7.2-1.8-.2-2.9 0 0-1.1-.2-3.2 1.2a11 11 0 0 0-5.6 0C7.1 3.8 6 4 6 4c-.4 1.1-.4 2.2-.2 2.9a4.3 4.3 0 0 0-1.2 3c0 3.8 2.3 4.9 5 5.2-.4.4-.6 1-.6 1.7',
  Instagram: 'M8 3.5h8A4.5 4.5 0 0 1 20.5 8v8a4.5 4.5 0 0 1-4.5 4.5H8A4.5 4.5 0 0 1 3.5 16V8A4.5 4.5 0 0 1 8 3.5ZM12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6ZM17 7v.01',
  Email: 'M4.5 5.5h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1ZM4 7l8 6 8-6',
}

export default function ContactIcon({ name }: { name: ContactName }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={SHAPES[name]} />
    </svg>
  )
}
