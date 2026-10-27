import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

const REFRESH_TOKEN_KEY = 'aoraforum.auth.refresh-token'
const INSTALLATION_ID_KEY = 'aoraforum.auth.installation-id'

let accessToken: string | null = null
let webRefreshToken: string | null = null
let webInstallationId: string | null = null
let mutationQueue: Promise<void> = Promise.resolve()

const isWeb = Platform.OS === 'web'

/**
 * Xếp tuần tự mọi thao tác ghi/xóa để refresh token không bị ghi đè sai thứ tự
 * khi login, refresh và logout xảy ra gần nhau.
 */
const enqueueMutation = <T>(mutation: () => Promise<T>) => {
  const result = mutationQueue.then(mutation, mutation)
  mutationQueue = result.then(
    () => undefined,
    () => undefined
  )
  return result
}

export const authTokenVault = {
  /** Access token chỉ tồn tại trong memory và mất khi ứng dụng khởi động lại. */
  getAccessToken() {
    return accessToken
  },

  setAccessToken(token: string | null) {
    accessToken = token
  },

  /** Chờ thao tác ghi trước đó hoàn tất rồi mới đọc refresh token từ vùng lưu trữ an toàn. */
  async getRefreshToken() {
    await mutationQueue

    if (isWeb) {
      return webRefreshToken
    }

    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY)
  },

  async getInstallationId() {
    await mutationQueue

    if (isWeb) {
      return webInstallationId
    }

    return SecureStore.getItemAsync(INSTALLATION_ID_KEY)
  },

  /**
   * Lưu refresh token và installation ID trước, sau đó mới công bố access token trong memory.
   * Nếu ghi SecureStore lỗi, refresh token dở dang sẽ bị xóa để tránh phiên nửa thành công.
   */
  async saveSession({
    accessToken: nextAccessToken,
    refreshToken,
    installationId
  }: {
    accessToken: string
    refreshToken: string
    installationId: string
  }) {
    return enqueueMutation(async () => {
      if (isWeb) {
        webRefreshToken = refreshToken
        webInstallationId = installationId
        accessToken = nextAccessToken
        return
      }

      try {
        await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken)
        await SecureStore.setItemAsync(INSTALLATION_ID_KEY, installationId)
        accessToken = nextAccessToken
      } catch (error) {
        accessToken = null
        await Promise.allSettled([
          SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY)
        ])
        throw error
      }
    })
  },

  /**
   * Xóa credential của phiên nhưng giữ installation ID để server vẫn nhận diện đúng thiết bị
   * trong lần đăng nhập tiếp theo.
   */
  async clear() {
    accessToken = null

    return enqueueMutation(async () => {
      accessToken = null
      webRefreshToken = null

      if (isWeb) {
        return
      }

      const results = await Promise.allSettled([
        SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY)
      ])
      const failedResult = results.find(
        (result) => result.status === 'rejected'
      )

      if (failedResult?.status === 'rejected') {
        throw failedResult.reason
      }
    })
  }
}
