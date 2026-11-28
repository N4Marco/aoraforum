import * as SecureStore from 'expo-secure-store'

const REFRESH_TOKEN_KEY = 'aoraforum.btl.refresh-token'
let accessToken: string | null = null
let pending: Promise<void> = Promise.resolve()

// Giữ thứ tự ghi và xóa token.
function store(action: () => Promise<void>) {
  const result = pending.then(action)
  pending = result.catch(() => {})
  return result
}

export const authTokenVault = {
  getAccessToken() {
    return accessToken
  },

  setAccessToken(token: string | null) {
    accessToken = token
  },

  async getRefreshToken() {
    await pending
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY)
  },

  saveSession({
    accessToken: token,
    refreshToken
  }: {
    accessToken: string
    refreshToken: string
  }) {
    return store(async () => {
      try {
        await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken)
        accessToken = token
      } catch (error) {
        accessToken = null
        await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY).catch(() => {})
        throw error
      }
    })
  },

  clear() {
    accessToken = null
    return store(async () => {
      accessToken = null
      await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY)
    })
  }
}
