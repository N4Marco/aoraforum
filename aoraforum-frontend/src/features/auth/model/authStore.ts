import { create } from 'zustand'

import { authApi } from '@/features/auth/api/authApi'
import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { authTokenVault } from '@/features/auth/storage/authTokenVault'
import { AuthRefreshCancelledError } from '@/shared/api/client'
import type {
  AuthSessionResponse,
  AuthSessionResponseUser
} from '@/features/auth/dto/AuthSessionResponse'
import type { AuthStatus } from '@/features/auth/model/types'
import type { LoginRequest } from '@/features/auth/dto/LoginRequest'

interface AuthState {
  user: AuthSessionResponseUser | null
  status: AuthStatus
  error: string | null
  refreshTokenExpiresAt: string | null
  shouldRedirectToSignIn: boolean
}

interface AuthActions {
  initialize: () => Promise<void>
  signIn: (request: LoginRequest) => Promise<boolean>
  acceptSession: (session: AuthSessionResponse) => Promise<boolean>
  signOut: () => Promise<void>
  clearLocalSession: () => Promise<void>
  refreshSession: () => Promise<string>
  expireSession: () => Promise<void>
  clearError: () => void
  consumeSignInRedirect: () => void
  updateProfileUser: (
    profile: Pick<
      AuthSessionResponseUser,
      'id' | 'username' | 'displayName' | 'avatarUrl'
    >,
    sessionVersion: number
  ) => void
}

type AuthStore = AuthState & AuthActions

let authOperationVersion = 0

export const getAuthSessionVersion = () => authOperationVersion

const anonymousState: Pick<
  AuthState,
  'user' | 'status' | 'error' | 'refreshTokenExpiresAt'
> = {
  user: null,
  status: 'anonymous',
  error: null,
  refreshTokenExpiresAt: null
}

const clearVaultSafely = async () => {
  try {
    await authTokenVault.clear()
  } catch {
    // Local state must still be cleared even if the native keychain is unavailable.
  }
}

const revokeUnusedSession = async (session: AuthSessionResponse) => {
  try {
    await authApi.logout({ refreshToken: session.refreshToken })
  } catch {
    // The token will expire server-side if this best-effort cleanup cannot run.
  }
}

/**
 * Nếu client không lưu được refresh token mới sau rotation, thu hồi ngay session vừa tạo
 * để server không giữ một phiên mà thiết bị không còn khả năng quản lý.
 */
const persistSessionOrRevoke = async (session: AuthSessionResponse) => {
  try {
    await authTokenVault.saveSession(session)
  } catch (error) {
    await revokeUnusedSession(session)
    throw error
  }
}

const authenticatedState = (
  session: AuthSessionResponse
): Pick<
  AuthState,
  | 'user'
  | 'status'
  | 'error'
  | 'refreshTokenExpiresAt'
  | 'shouldRedirectToSignIn'
> => ({
  user: session.user,
  status: 'authenticated',
  error: null,
  refreshTokenExpiresAt: session.refreshTokenExpiresAt,
  shouldRedirectToSignIn: false
})

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  status: 'idle',
  error: null,
  refreshTokenExpiresAt: null,
  shouldRedirectToSignIn: false,

  updateProfileUser: (profile, sessionVersion) => {
    const { user, status } = get()
    if (
      sessionVersion !== authOperationVersion ||
      status !== 'authenticated' ||
      user?.id !== profile.id
    )
      return
    if (
      user.username === profile.username &&
      user.displayName === profile.displayName &&
      user.avatarUrl === profile.avatarUrl
    )
      return
    set({
      user: {
        ...user,
        username: profile.username,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl
      }
    })
  },

  /**
   * Khởi tạo auth khi mở ứng dụng: đọc refresh token đã lưu, gọi refresh để lấy access token
   * mới và chỉ chuyển sang authenticated sau khi lưu phiên mới thành công.
   */
  initialize: async () => {
    if (get().status !== 'idle') {
      return
    }

    const operationVersion = ++authOperationVersion
    let hadStoredSession = false
    set({ status: 'initializing', error: null })

    try {
      const refreshToken = await authTokenVault.getRefreshToken()

      if (operationVersion !== authOperationVersion) {
        return
      }

      if (!refreshToken) {
        set({ ...anonymousState, shouldRedirectToSignIn: false })
        return
      }

      hadStoredSession = true
      const session = await authApi.refresh({ refreshToken })

      if (operationVersion !== authOperationVersion) {
        await revokeUnusedSession(session)
        return
      }

      await persistSessionOrRevoke(session)

      if (operationVersion !== authOperationVersion) {
        await revokeUnusedSession(session)
        return
      }

      set(authenticatedState(session))
    } catch {
      if (operationVersion !== authOperationVersion) {
        return
      }

      await clearVaultSafely()
      set({
        ...anonymousState,
        error: hadStoredSession ? 'Bạn cần đăng nhập lại để tiếp tục.' : null,
        shouldRedirectToSignIn: hadStoredSession
      })
    }
  },

  /**
   * Đăng nhập và lưu phiên trả về. Khi thất bại, lưu lỗi cho form và trả false.
   * authOperationVersion ngăn một response cũ ghi đè thao tác logout/login mới hơn.
   */
  signIn: async (request) => {
    const currentStatus = get().status

    if (currentStatus === 'authenticated') {
      return true
    }

    if (currentStatus === 'signing-in' || currentStatus === 'signing-out') {
      return false
    }

    const operationVersion = ++authOperationVersion
    set({
      user: null,
      status: 'signing-in',
      error: null,
      shouldRedirectToSignIn: false
    })

    let session: AuthSessionResponse | null = null

    try {
      session = await authApi.login({
        ...request,
        email: request.email.trim()
      })

      if (operationVersion !== authOperationVersion) {
        await revokeUnusedSession(session)
        return false
      }

      await authTokenVault.saveSession(session)

      if (operationVersion !== authOperationVersion) {
        await revokeUnusedSession(session)
        return false
      }

      set(authenticatedState(session))
      return true
    } catch (error) {
      if (session) {
        await revokeUnusedSession(session)
      }

      if (operationVersion !== authOperationVersion) {
        return false
      }

      authTokenVault.setAccessToken(null)
      await clearVaultSafely()
      const message = getApiErrorMessage(error)
      set({
        ...anonymousState,
        error: message,
        shouldRedirectToSignIn: false
      })
      return false
    }
  },

  /** Lưu phiên tạo bởi đăng ký, OAuth hoặc passkey theo cùng quy tắc an toàn của login. */
  acceptSession: async (session) => {
    const operationVersion = ++authOperationVersion
    set({
      user: null,
      status: 'signing-in',
      error: null,
      shouldRedirectToSignIn: false
    })

    try {
      await persistSessionOrRevoke(session)

      if (operationVersion !== authOperationVersion) {
        await revokeUnusedSession(session)
        return false
      }

      set(authenticatedState(session))
      return true
    } catch (error) {
      if (operationVersion === authOperationVersion) {
        set({
          ...anonymousState,
          error: 'Không thể lưu phiên đăng nhập an toàn. Vui lòng thử lại.',
          shouldRedirectToSignIn: false
        })
      }
      throw error
    }
  },

  /**
   * Xóa access token khỏi memory ngay lập tức, cố gắng thu hồi token family trên server,
   * rồi xóa refresh token cục bộ kể cả khi server đang mất kết nối.
   */
  signOut: async () => {
    if (get().status === 'signing-out') {
      return
    }

    const operationVersion = ++authOperationVersion
    let localClearError: unknown = null
    authTokenVault.setAccessToken(null)
    set({ status: 'signing-out', error: null, shouldRedirectToSignIn: false })

    try {
      const refreshToken = await authTokenVault.getRefreshToken()

      if (refreshToken) {
        await authApi.logout({ refreshToken })
      }
    } catch {
      // Logout remains local-first when the server cannot be reached.
    } finally {
      try {
        await authTokenVault.clear()
      } catch (error) {
        localClearError = error
      }

      if (operationVersion === authOperationVersion) {
        set({
          ...anonymousState,
          error: localClearError
            ? 'Chưa thể đăng xuất hoàn toàn. Vui lòng thử lại.'
            : null,
          shouldRedirectToSignIn: false
        })
      }
    }

    if (localClearError) {
      throw new Error('Chưa thể đăng xuất hoàn toàn. Vui lòng thử lại.')
    }
  },

  /** Xóa phiên trên thiết bị sau khi server đã thu hồi toàn bộ session. */
  clearLocalSession: async () => {
    ++authOperationVersion
    authTokenVault.setAccessToken(null)
    let clearError: unknown = null

    try {
      await authTokenVault.clear()
    } catch (error) {
      clearError = error
    } finally {
      set({
        ...anonymousState,
        error: clearError
          ? 'Chưa thể xóa thông tin đăng nhập trên thiết bị. Vui lòng thử lại.'
          : null,
        shouldRedirectToSignIn: false
      })
    }

    if (clearError) {
      throw clearError
    }
  },

  /**
   * Rotation refresh token và cập nhật đồng thời vault + auth state.
   * Axios đảm bảo tại một thời điểm chỉ có một lời gọi hàm này đang chạy.
   */
  refreshSession: async () => {
    const operationVersion = authOperationVersion
    const refreshToken = await authTokenVault.getRefreshToken()

    if (!refreshToken) {
      throw new Error('Bạn cần đăng nhập lại để tiếp tục.')
    }

    const session = await authApi.refresh({ refreshToken })

    if (operationVersion !== authOperationVersion) {
      await revokeUnusedSession(session)
      throw new AuthRefreshCancelledError()
    }

    await persistSessionOrRevoke(session)

    if (operationVersion !== authOperationVersion) {
      await revokeUnusedSession(session)
      throw new AuthRefreshCancelledError()
    }

    set(authenticatedState(session))
    return session.accessToken
  },

  /**
   * Kết thúc phiên cục bộ sau khi refresh thất bại và yêu cầu router đưa người dùng về đăng nhập.
   */
  expireSession: async () => {
    const currentStatus = get().status

    if (
      currentStatus === 'anonymous' ||
      currentStatus === 'signing-in' ||
      currentStatus === 'signing-out'
    ) {
      return
    }

    ++authOperationVersion
    authTokenVault.setAccessToken(null)
    await clearVaultSafely()
    set({
      ...anonymousState,
      error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
      shouldRedirectToSignIn: true
    })
  },

  clearError: () => set({ error: null }),
  consumeSignInRedirect: () => set({ shouldRedirectToSignIn: false })
}))
