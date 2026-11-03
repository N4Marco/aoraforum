import {
  AxiosHeaders,
  create,
  type AxiosError,
  type InternalAxiosRequestConfig
} from 'axios'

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
export const rawApiClient = create(defaultConfig)

/** Client cho API cần đăng nhập; tự gắn access token và xử lý 401. */
export const apiClient = create(defaultConfig)

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _authRetry?: boolean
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
let refreshPromise: Promise<string> | null = null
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

// Access token được đọc đồng bộ từ memory ngay trước khi gửi request.
apiClient.interceptors.request.use((config) => {
  const accessToken = authTokenVault.getAccessToken()

  if (accessToken) {
    config.headers = AxiosHeaders.from(config.headers)
    config.headers.set('Authorization', `Bearer ${accessToken}`)
  }

  return config
})

/**
 * Dùng chung một Promise refresh cho mọi request cùng nhận 401, tránh nhiều request
 * đồng thời dùng lại cùng refresh token một lần.
 */
const refreshAccessTokenOnce = () => {
  if (!authLifecycleHandlers) {
    return Promise.reject(
      new Error('Tính năng đăng nhập chưa sẵn sàng. Vui lòng thử lại.')
    )
  }

  if (!refreshPromise) {
    refreshPromise = authLifecycleHandlers.refreshAccessToken().finally(() => {
      refreshPromise = null
    })
  }

  return refreshPromise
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

/**
 * Khi API trả 401: refresh một lần, gắn access token mới và thử lại request đúng một lần.
 * Nếu refresh thất bại, auth store xóa credential và chuyển người dùng về màn hình đăng nhập.
 */
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetriableRequestConfig | undefined

    if (error.response?.status !== 401 || !originalRequest) {
      return Promise.reject(error)
    }

    if (originalRequest._authRetry) {
      await notifySessionExpiredOnce()
      return Promise.reject(error)
    }

    originalRequest._authRetry = true

    try {
      const accessToken = await refreshAccessTokenOnce()
      originalRequest.headers = AxiosHeaders.from(originalRequest.headers)
      originalRequest.headers.set('Authorization', `Bearer ${accessToken}`)
      return apiClient(originalRequest)
    } catch (refreshError) {
      if (refreshError instanceof AuthRefreshCancelledError) {
        return Promise.reject(refreshError)
      }

      await notifySessionExpiredOnce()
      return Promise.reject(refreshError)
    }
  }
)
