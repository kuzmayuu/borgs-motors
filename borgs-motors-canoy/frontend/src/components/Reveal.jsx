import { useEffect, useState } from 'react'
import { useInView } from '../hooks'

/** Fades/slides its content in when scrolled into view. */
export function Reveal({ as: Tag = 'div', className = '', children, ...rest }) {
  const [ref, seen] = useInView()
  return (
    <Tag ref={ref} className={`reveal ${seen ? 'in' : ''} ${className}`} {...rest}>
      {children}
    </Tag>
  )
}

/** Number that counts up from 0 when scrolled into view. */
export function CountUp({ to }) {
  const [ref, seen] = useInView()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!seen) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setN(to); return }
    let raf, t0
    const step = (t) => {
      t0 ??= t
      const p = Math.min((t - t0) / 1000, 1)
      setN(Math.round(to * (1 - (1 - p) ** 3)))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [seen, to])
  return <b ref={ref}>{n}</b>
}
