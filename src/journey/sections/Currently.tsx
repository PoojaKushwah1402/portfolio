'use client'

import { useEffect, useState } from 'react'

const READING_MS = 3600

/** What I am up to, one line at a time. The lines share one spot, so nothing around them moves. */
export default function Currently({ lines }: { lines: string[] }) {
  const [shown, setShown] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => setShown((i) => (i + 1) % lines.length), READING_MS)
    return () => clearInterval(timer)
  }, [lines.length])

  return (
    <span className="currently">
      {lines.map((line, i) => (
        <span key={line} className={i === shown ? 'shown' : undefined}>Currently, {line}</span>
      ))}
    </span>
  )
}
