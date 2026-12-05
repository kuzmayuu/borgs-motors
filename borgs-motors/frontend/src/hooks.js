import { useEffect, useRef, useState } from 'react'

/** GET a JSON url once: returns { data, error, loading }. */
export function useFetch(url) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  useEffect(() => {
    let ignore = false
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`Request failed (${r.status})`)
        return r.json()
      })
      .then((data) => !ignore && setState({ data, error: null, loading: false }))
      .catch((error) => !ignore && setState({ data: null, error, loading: false }))
    return () => { ignore = true }
  }, [url])
  return state
}

/** Becomes true the first time the element scrolls into view. */
export function useInView(threshold = 0.12) {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (!('IntersectionObserver' in window)) { setSeen(true); return }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect() }
    }, { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [seen, threshold])
  return [ref, seen]
}
