import axios from 'axios'

const runtimeApiUrl = globalThis.window?.__DARYUM_CONFIG__?.API_URL
const viteApiUrl = import.meta.env.VITE_API_URL
const apiUrl = (runtimeApiUrl || viteApiUrl || 'http://localhost:8000/api').replace(/\/$/, '')

const http = axios.create({
  baseURL: apiUrl.endsWith('/api') ? apiUrl : `${apiUrl}/api`,
  headers: {
    Accept: 'application/json',
  },
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('daryum_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('daryum_token')
      localStorage.removeItem('daryum_user')
    }

    return Promise.reject(error)
  },
)

export default http
