'use client'

import { useEffect } from 'react'

let started = false

/** Starts the 3D drive once the page is readable. It runs until the page is closed. */
export default function JourneyRuntime() {
  useEffect(() => {
    if (started) return
    started = true
    import('./engine/app')
      .then(({ startJourney }) => startJourney())
      .catch((error) => {
        console.error('The drive could not start, showing the plain page.', error)
        document.documentElement.classList.remove('loading')
        document.documentElement.classList.add('still')
      })
  }, [])

  return null
}
