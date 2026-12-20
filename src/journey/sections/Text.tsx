import { Fragment } from 'react'

const Arrow = () => (
  <svg className="arrow" viewBox="0 0 24 14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="to">
    <path d="M1.5 7h20M15.5 1.5 21.5 7l-6 5.5" />
  </svg>
)

/** Draws the arrows in a text, because the web font does not carry them. */
export default function Text({ children }: { children: string }) {
  return children.split('→').map((part, i) => (
    <Fragment key={i}>
      {i > 0 && <Arrow />}
      {part}
    </Fragment>
  ))
}
