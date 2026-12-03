import { useEffect, useRef, useState } from 'react'

/** Smoothly counts up to the target value for stat cards. */
export default function AnimatedNumber({ value, duration = 800, prefix = '', suffix = '', format }) {
  const [display, setDisplay] = useState(0)
  const fromRef = useRef(0)
  const rafRef = useRef(null)

  useEffect(() => {
    const target = Number(value) || 0
    if (target === 0) { setDisplay(0); return }
    const start = performance.now()
    const from = fromRef.current
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3) // ease-out cubic
      const current = Math.round(from + (target - from) * eased)
      setDisplay(current)
      if (p < 1) rafRef.current = requestAnimationFrame(tick)
      else fromRef.current = target
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [value, duration])

  const text = format ? format(display) : display.toLocaleString('en-IN')
  return <span className="tabular-nums">{prefix}{text}{suffix}</span>
}
