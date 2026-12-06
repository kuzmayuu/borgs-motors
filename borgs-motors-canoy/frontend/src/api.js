import axios from 'axios'

/** Shared Axios instance for the PHP API running on XAMPP Apache. */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost/borgs-api',
  timeout: 10000,
})

export default api
