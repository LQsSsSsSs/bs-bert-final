import axios from 'axios'

const fallbackBaseUrl = 'http://127.0.0.1:8000'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || fallbackBaseUrl,
  timeout: 120000
})

