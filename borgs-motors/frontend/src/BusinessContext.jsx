import { createContext, useContext } from 'react'
import { useFetch } from './hooks'

const BusinessContext = createContext({ business: null, error: null, loading: true })

/** Loads /api/business once so Header, Footer and pages can share it. */
export function BusinessProvider({ children }) {
  const { data, error, loading } = useFetch('/api/business')
  return (
    <BusinessContext.Provider value={{ business: data, error, loading }}>
      {children}
    </BusinessContext.Provider>
  )
}

export const useBusiness = () => useContext(BusinessContext)
