import * as axios from 'axios'
import type { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { env } from '@/config/env'
import { authTokenVault } from './authTokenVault'

const defaultConfig = {
  baseURL: env.API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 15_000
}

/** Client không gắn access token, dùng riêng cho login, refresh và logout. */
export const rawApiClient = axios.create(defaultConfig)

/** Client cho API cần đăng nhập; tự gắn access token và xử lý 401. */
export const apiClient = axios.create(defaultConfig)

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

export interface AuthLifecycleHandlers {
  refreshAccessToken: () => Promise<string>
  onSessionExpired: () => Promise<void> | void
}

export class AuthRefreshCancelledError extends Error {
  constructor() {
    super('Không thể hoàn tất yêu cầu. Vui lòng thử lại.')
    this.name = 'AuthRefreshCancelledError'
  }
}

let authLifecycleHandlers: AuthLifecycleHandlers | null = null
let expirationPromise: Promise<void> | null = null

/**
 * Kết nối interceptor với auth store mà không tạo vòng import trực tiếp giữa hai module.
 */
export const configureAuthLifecycle = (handlers: AuthLifecycleHandlers) => {
  authLifecycleHandlers = handlers

  return () => {
    if (authLifecycleHandlers === handlers) {
      authLifecycleHandlers = null
    }
  }
}

// Bộ chặn request: lấy access token trong bộ nhớ và gắn vào header.
apiClient.interceptors.request.use((config) => {
  const accessToken = authTokenVault.getAccessToken()

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

// Các request nhận 401 cùng lúc chờ chung một lần làm mới phiên.
let isRefreshing = false

interface FailedRequest {
  resolve: (token: string) => void
  reject: (reason: unknown) => void
}

let failedQueue: FailedRequest[] = []

const processQueue = (error: unknown, token?: string) => {
  failedQueue.forEach((request) => {
    if (token !== undefined) {
      request.resolve(token)
    } else {
      request.reject(error)
    }
  })

  failedQueue = []
}

/** Chỉ phát một lần sự kiện hết phiên khi nhiều request cùng thất bại. */
const notifySessionExpiredOnce = () => {
  if (!authLifecycleHandlers) {
    return Promise.resolve()
  }

  if (!expirationPromise) {
    expirationPromise = Promise.resolve(
      authLifecycleHandlers.onSessionExpired()
    ).finally(() => {
      expirationPromise = null
    })
  }

  return expirationPromise
}

// Bộ chặn response: làm mới phiên khi nhận 401 và thử lại mỗi request tối đa một lần.
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined

    if (error.response?.status !== 401 || !originalRequest) {
      return Promise.reject(error)
    }

    if (originalRequest._retry) {
      await notifySessionExpiredOnce()
      return Promise.reject(error)
    }

    // Đánh dấu cả request chờ trong hàng đợi để tránh lặp refresh khi thử lại.
    originalRequest._retry = true

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then((token) => {
        originalRequest.headers.Authorization = `Bearer ${token}`
        return apiClient(originalRequest)
      })
    }

    if (!authLifecycleHandlers) {
      return Promise.reject(
        new Error('Tính năng đăng nhập chưa sẵn sàng. Vui lòng thử lại.')
      )
    }

    isRefreshing = true

    try {
      // Auth store đọc SecureStore, gọi refresh và lưu lại phiên mới.
      const accessToken = await authLifecycleHandlers.refreshAccessToken()
      originalRequest.headers.Authorization = `Bearer ${accessToken}`
      processQueue(null, accessToken)
      return apiClient(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError)

      if (refreshError instanceof AuthRefreshCancelledError) {
        return Promise.reject(refreshError)
      }

      await notifySessionExpiredOnce()
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)
