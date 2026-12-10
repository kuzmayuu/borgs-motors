import axios from 'axios'

/** Shared Axios instance for the Spring Boot API (backend folder, port 8080). */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8080/borgs-api',
  timeout: 10000,
})

export default api
