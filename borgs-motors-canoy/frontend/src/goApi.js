import http from './api'

// Brand fonts from the UI guide (Exo 2, Montserrat, Orbitron), loaded once for Go's pages.
if (typeof document !== 'undefined' && !document.getElementById('go-fonts')) {
  const link = document.createElement('link')
  link.id = 'go-fonts'
  link.rel = 'stylesheet'
  link.href = 'https://fonts.googleapis.com/css2?family=Exo+2:ital,wght@0,600;0,800;1,800&family=Montserrat:wght@400;500;600;700&family=Orbitron:wght@600;800&display=swap'
  document.head.appendChild(link)
}

/**
 * Go's module: calls to the products API (backend/routes/go.php) through the team's shared Axios instance.
 * Each call resolves to { success, data, meta } or throws an Error with a readable message.
 */
async function req(promise) {
  try {
    const { data } = await promise
    if (!data?.success) throw new Error(data?.message || 'Request failed')
    return data
  } catch (e) {
    if (e.response) throw new Error(e.response.data?.message || e.response.data?.error || `Request failed (${e.response.status})`)
    if (e.request) throw new Error('Cannot reach the server. Is the Spring Boot backend running?')
    throw e
  }
}

export const api = {
  products: (params) => req(http.get('/products', { params })),
  product: (id) => req(http.get(`/products/${id}`)),
  categories: () => req(http.get('/categories')),
  brands: () => req(http.get('/brands')),
  featured: () => req(http.get('/featured')),
  validateCart: (items) =>
    req(http.post('/cart/validate', { items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })) })),
}

export const peso = (n) =>
  '₱' + Number(n).toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
