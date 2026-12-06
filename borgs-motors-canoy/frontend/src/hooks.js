import axios from 'axios'
import { useEffect, useRef, useState } from 'react'
import api from './api'

/** GET an API path once (e.g. '/branches'): returns { data, error, loading }. */
export function useFetch(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  useEffect(() => {
    const controller = new AbortController()
    api
      .get(path, { signal: controller.signal })
      .then((res) => setState({ data: res.data, error: null, loading: false }))
      .catch((error) => {
        if (axios.isCancel(error)) return
        setState({ data: null, error, loading: false })
      })
    return () => controller.abort()
  }, [path])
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
