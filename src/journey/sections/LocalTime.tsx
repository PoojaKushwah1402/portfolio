'use client'

import { useEffect, useState } from 'react'

const REFRESH_MS = 15_000

/** The time where I am. The page is built once, so the clock only starts in the browser. */
export default function LocalTime({ timeZone }: { timeZone: string }) {
  const [time, setTime] = useState<string>()

  useEffect(() => {
    const update = () => setTime(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone }))
    update()
    const timer = setInterval(update, REFRESH_MS)
    return () => clearInterval(timer)
  }, [timeZone])

  return time ? <>It&apos;s <time>{time}</time> where I am</> : null
}
