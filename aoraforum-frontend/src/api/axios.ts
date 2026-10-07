import axios from 'axios'
import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { handleGlobalError } from '../utils/errorHandlers'

const API_URL = process.env.EXPO_BASE_URL

export const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
})

const getAccessToken = async () => {
  if (Platform.OS === 'web') {
    return localStorage.getItem('accessToken')
  }
  return await SecureStore.getItemAsync('accessToken')
}

const setAccessToken = async (token: string) => {
  if (Platform.OS === 'web') {
    localStorage.setItem('accessToken', token)
  } else {
    await SecureStore.setItemAsync('accessToken', token)
  }
}

const clearAuthData = async () => {
  if (Platform.OS === 'web') {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('userRole')
    localStorage.removeItem('userEmail')
  } else {
    await SecureStore.deleteItemAsync('accessToken')
    await SecureStore.deleteItemAsync('userRole')
    await SecureStore.deleteItemAsync('userEmail')
  }
}

apiClient.interceptors.request.use(
  async (config) => {
    const token = await getAccessToken()
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Bộ chặn Response (Interceptor) để tự động làm mới (refresh) token khi hết hạn
let isRefreshing = false

interface FailedRequest {
  resolve: (value: string | PromiseLike<string>) => void
  reject: (reason?: unknown) => void
}
let failedQueue: FailedRequest[] = []

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token) {
      prom.resolve(token)
    }
  })

  failedQueue = []
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!error.response) {
      error.message =
        'Không thể kết nối đến hệ thống. Vui lòng kiểm tra kết nối mạng và thử lại sau.'
      return Promise.reject(error)
    }

    const originalRequest = error.config

    // Kiểm tra xem lỗi có phải là 401 Unauthorized và request chưa được thử lại lần nào không
    if (error.response?.status === 401 && !originalRequest._retry) {
      // Tránh vòng lặp vô hạn nếu việc refresh token cũng thất bại
      if (
        originalRequest.url === '/auth/refresh' ||
        originalRequest.url === '/auth/login'
      ) {
        handleGlobalError(error)
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            return apiClient(originalRequest)
          })
          .catch((err) => {
            handleGlobalError(err)
            return Promise.reject(err)
          })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const refreshResponse = await axios.post(
          `${API_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        )
        const { accessToken } = refreshResponse.data

        await setAccessToken(accessToken)
        apiClient.defaults.headers.common['Authorization'] =
          `Bearer ${accessToken}`
        originalRequest.headers.Authorization = `Bearer ${accessToken}`

        processQueue(null, accessToken)
        return apiClient(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        await clearAuthData()
        // Note: Ở đây thường có logic đẩy page về /login bằng window.location
        // Nhưng với Expo/React Native không có cửa sổ window -> có thể bắn event hoặc dùng quản lý state để điều hướng
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    handleGlobalError(error)
    return Promise.reject(error)
  }
)
