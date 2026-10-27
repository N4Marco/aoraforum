import {
  AxiosHeaders,
  create,
  type AxiosError,
  type InternalAxiosRequestConfig
} from 'axios'

import { authTokenVault } from './authTokenVault'

const LOCAL_ANDROID_API_URL = 'http://10.0.2.2:8080/api/v1'
const appEnvironment = process.env.EXPO_PUBLIC_APP_ENV?.trim() || 'local'
const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim()
const apiUrl = (
  configuredApiUrl ||
  (appEnvironment === 'local' ? LOCAL_ANDROID_API_URL : undefined)
)?.replace(/\/+$/, '')

const getApiConfigurationError = () => {
  if (appEnvironment !== 'local' && appEnvironment !== 'dev') {
    return 'Ứng dụng chưa thể kết nối tới máy chủ. Vui lòng thử lại sau.'
  }

  if (!apiUrl) {
    return 'Ứng dụng chưa thể kết nối tới máy chủ. Vui lòng thử lại sau.'
  }

  if (appEnvironment === 'dev' && !apiUrl.startsWith('https://')) {
    return 'Ứng dụng chưa thể kết nối an toàn tới máy chủ.'
  }

  return null
}

const apiConfigurationError = getApiConfigurationError()

const defaultConfig = {
  baseURL: apiUrl,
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

const rejectMissingApiUrl = (config: InternalAxiosRequestConfig) => {
  if (apiConfigurationError) {
    return Promise.reject(new Error(apiConfigurationError))
  }

  return config
}

rawApiClient.interceptors.request.use(rejectMissingApiUrl)

// Access token được đọc đồng bộ từ memory ngay trước khi gửi request.
apiClient.interceptors.request.use(async (config) => {
  const checkedConfig = await rejectMissingApiUrl(config)
  const accessToken = authTokenVault.getAccessToken()

  if (accessToken) {
    checkedConfig.headers = AxiosHeaders.from(checkedConfig.headers)
    checkedConfig.headers.set('Authorization', `Bearer ${accessToken}`)
  }

  return checkedConfig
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
