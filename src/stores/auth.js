import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import http from '@/api/http'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('daryum_token'))
  const user = ref(JSON.parse(localStorage.getItem('daryum_user') || 'null'))
  const loading = ref(false)
  const error = ref('')

  const isAuthenticated = computed(() => Boolean(token.value))

  function persist(payload) {
    token.value = payload.token
    user.value = payload.user
    localStorage.setItem('daryum_token', payload.token)
    localStorage.setItem('daryum_user', JSON.stringify(payload.user))
  }

  async function login(credentials) {
    loading.value = true
    error.value = ''

    try {
      const response = await http.post('/login', credentials)
      persist(response.data.data)
      return response.data.data
    } catch (err) {
      error.value = err.response?.data?.message || 'تعذر تسجيل الدخول'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function register(payload) {
    loading.value = true
    error.value = ''

    try {
      const response = await http.post('/register', payload)
      persist(response.data.data)
      return response.data.data
    } catch (err) {
      error.value = err.response?.data?.message || 'تعذر إنشاء الحساب'
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchMe() {
    if (!token.value) return null

    const response = await http.get('/me')
    user.value = response.data.data
    localStorage.setItem('daryum_user', JSON.stringify(user.value))
    return user.value
  }

  async function logout() {
    try {
      if (token.value) {
        await http.post('/logout')
      }
    } finally {
      token.value = null
      user.value = null
      localStorage.removeItem('daryum_token')
      localStorage.removeItem('daryum_user')
    }
  }

  return {
    token,
    user,
    loading,
    error,
    isAuthenticated,
    login,
    register,
    fetchMe,
    logout,
  }
})
