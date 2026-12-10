import axios from 'axios'

/* Repolidon's API calls (checkout + admin). Same base URL as api.js, but it sends the admin login cookie.
   Open the site at http://localhost:5173 (not 127.0.0.1) so the cookie is sent. */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8080/borgs-api',
  timeout: 10000,
  withCredentials: true,
})

// If the admin session ends while using an admin page, go back to the login page.
api.interceptors.response.use(
  (r) => r,
  (error) => {
    const url = error.config?.url || ''
    if (
      error.response?.status === 401 &&
      !url.startsWith('/admin/login') &&
      !url.startsWith('/admin/me') &&
      window.location.pathname.startsWith('/admin') &&
      window.location.pathname !== '/admin/login'
    ) {
      window.location.assign('/admin/login')
    }
    return Promise.reject(error)
  },
)

export function errorMessage(e, fallback = 'Something went wrong. Please try again.') {
  if (e?.response) return e.response.data?.message || fallback
  return 'Cannot reach the server. Is the Spring Boot backend running, and MySQL started in XAMPP?'
}

/* ---- public ---- */
// payload: { customerName, contactNumber, items: [{ productId, quantity }] } -> { reference_number }
export const placeOrder = (payload) => api.post('/orders', payload).then((r) => r.data.data)

/* ---- admin ---- */
export const adminLogin = (username, password) => api.post('/admin/login', { username, password }).then((r) => r.data.data)
export const adminLogout = () => api.post('/admin/logout').then((r) => r.data.data)
export const adminMe = () => api.get('/admin/me').then((r) => r.data.data)

export const getAdminOrders = (params) => api.get('/admin/orders', { params }).then((r) => r.data.data)
export const updateAdminOrder = (id, fields) => api.put(`/admin/orders/${id}`, fields).then((r) => r.data.data)

// resolves to { data: [...products], meta: { total, page, pages, per_page } }
export const getAdminProducts = (params) => api.get('/admin/products', { params }).then((r) => r.data)
export const updateAdminProduct = (id, fields) => api.put(`/admin/products/${id}`, fields).then((r) => r.data.data)

/* ---- payments + receipts (admin) ---- */
// fields: { method: 'cash' | 'ewallet', amount_tendered?, reference_no? } -> receipt
export const payOrder = (id, fields) => api.post(`/admin/orders/${id}/payment`, fields).then((r) => r.data.data)
export const getOrderReceipt = (id) => api.get(`/admin/orders/${id}/receipt`).then((r) => r.data.data)
export const getReceipt = (code) => api.get(`/admin/receipts/${encodeURIComponent(code)}`).then((r) => r.data.data)

/* ---- inventory + low-stock alerts (admin) ---- */
// resolves to { data: [...products], meta: { total, page, pages, per_page } }
export const getStock = (params) => api.get('/admin/stock', { params }).then((r) => r.data)
export const getStockAlerts = () => api.get('/admin/stock/alerts').then((r) => r.data.data)
export const resolveStockAlert = (id) => api.put(`/admin/stock/alerts/${id}/resolve`, {}).then((r) => r.data.data)
export const setStockThreshold = (productId, value) =>
  api.put(`/admin/stock/${productId}/threshold`, { low_stock_threshold: value }).then((r) => r.data.data)
