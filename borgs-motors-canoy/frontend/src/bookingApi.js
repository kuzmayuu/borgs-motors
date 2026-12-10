import axios from 'axios'
import { errorMessage } from './repolidonApi'

/* Canoy's Service Booking API calls. withCredentials so the admin login cookie is sent to the /admin/bookings routes.
   Open the site at http://localhost:5173 (not 127.0.0.1). */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8080/borgs-api',
  timeout: 10000,
  withCredentials: true,
})

// If the admin session ends while using an admin page, go back to the login page.
api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
      window.location.assign('/admin/login')
    }
    return Promise.reject(error)
  },
)

export { errorMessage }

/* ---- public ---- */
export const getBookingOptions = () => api.get('/booking/options').then((r) => r.data.data)
export const getSlots = (branchId, date) => api.get('/booking/slots', { params: { branchId, date } }).then((r) => r.data.data)
export const createBooking = (payload) => api.post('/bookings', payload).then((r) => r.data.data)
export const lookupBooking = (reference, contactNumber) => api.post('/bookings/lookup', { reference, contactNumber }).then((r) => r.data.data)
export const cancelBooking = (reference, contactNumber) => api.post('/bookings/cancel', { reference, contactNumber }).then((r) => r.data.data)

/* ---- admin ---- */
export const getAdminBookings = (params) => api.get('/admin/bookings', { params }).then((r) => r.data.data)
export const updateAdminBooking = (id, fields) => api.put(`/admin/bookings/${id}`, fields).then((r) => r.data.data)
