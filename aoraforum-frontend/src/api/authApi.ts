import { isAxiosError } from 'axios'

import type {
  ApiErrorResponse,
  AuthCapabilitiesResponse,
  AuthSessionResponse,
  ChangePasswordRequest,
  LoginRequest,
  LogoutRequest,
  OAuthCompleteRequest,
  OAuthCompleteResponse,
  OAuthLinkRequest,
  OAuthProvider,
  OAuthStartResponse,
  OtpChallengeResponse,
  PasskeyCompleteRequest,
  PasskeyOptionsResponse,
  PasskeyRegistrationStartRequest,
  PasswordResetCompleteRequest,
  PasswordResetStartRequest,
  RefreshTokenRequest,
  RegistrationCompleteRequest,
  RegistrationStartRequest
} from '@/types/auth'

import { apiClient, rawApiClient } from './axios'

export class AuthFlowError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthFlowError'
  }
}

export const authApi = {
  async login(request: LoginRequest) {
    const response = await rawApiClient.post<AuthSessionResponse>(
      '/auth/login',
      request
    )
    return response.data
  },

  async refresh(request: RefreshTokenRequest) {
    const response = await rawApiClient.post<AuthSessionResponse>(
      '/auth/refresh',
      request
    )
    return response.data
  },

  async logout(request: LogoutRequest) {
    await rawApiClient.post('/auth/logout', request)
  },

  async capabilities() {
    const response =
      await rawApiClient.get<AuthCapabilitiesResponse>('/auth/capabilities')
    return response.data
  },

  async startRegistration(request: RegistrationStartRequest) {
    const response = await rawApiClient.post<OtpChallengeResponse>(
      '/auth/register/start',
      request
    )
    return response.data
  },

  async completeRegistration(request: RegistrationCompleteRequest) {
    const response = await rawApiClient.post<AuthSessionResponse>(
      '/auth/register/complete',
      request
    )
    return response.data
  },

  async resendRegistrationOtp(transactionToken: string) {
    const response = await rawApiClient.post<OtpChallengeResponse>(
      '/auth/register/resend',
      { transactionToken }
    )
    return response.data
  },

  async forgotPassword(request: PasswordResetStartRequest) {
    const response = await rawApiClient.post<OtpChallengeResponse>(
      '/auth/password/forgot',
      request
    )
    return response.data
  },

  async resetPassword(request: PasswordResetCompleteRequest) {
    await rawApiClient.post('/auth/password/reset', request)
  },

  async changePassword(request: ChangePasswordRequest) {
    await apiClient.post('/auth/password/change', request)
  },

  async logoutAll() {
    await apiClient.post('/auth/logout-all')
  },

  async startOAuth(provider: OAuthProvider, redirectUri: string) {
    const response = await rawApiClient.post<OAuthStartResponse>(
      `/auth/oauth/${provider}/start`,
      { redirectUri }
    )
    return response.data
  },

  async completeOAuth(provider: OAuthProvider, request: OAuthCompleteRequest) {
    const response = await rawApiClient.post<OAuthCompleteResponse>(
      `/auth/oauth/${provider}/complete`,
      request
    )
    return response.data
  },

  async linkOAuth(provider: OAuthProvider, request: OAuthLinkRequest) {
    const response = await rawApiClient.post<OAuthCompleteResponse>(
      `/auth/oauth/${provider}/link`,
      request
    )
    return response.data
  },

  async startManagedOAuth(provider: OAuthProvider, redirectUri: string) {
    const response = await apiClient.post<OAuthStartResponse>(
      `/auth/oauth/${provider}/manage/start`,
      { redirectUri }
    )
    return response.data
  },

  async completeManagedOAuth(
    provider: OAuthProvider,
    request: OAuthCompleteRequest
  ) {
    await apiClient.post(`/auth/oauth/${provider}/manage/complete`, request)
  },

  async startPasskeyRegistration(request: PasskeyRegistrationStartRequest) {
    const response = await rawApiClient.post<PasskeyOptionsResponse>(
      '/auth/passkeys/register/start',
      request
    )
    return response.data
  },

  async completePasskeyRegistration(request: PasskeyCompleteRequest) {
    const response = await rawApiClient.post<AuthSessionResponse>(
      '/auth/passkeys/register/complete',
      request
    )
    return response.data
  },

  async startPasskeyAuthentication() {
    const response = await rawApiClient.post<PasskeyOptionsResponse>(
      '/auth/passkeys/authenticate/start'
    )
    return response.data
  },

  async completePasskeyAuthentication(request: PasskeyCompleteRequest) {
    const response = await rawApiClient.post<AuthSessionResponse>(
      '/auth/passkeys/authenticate/complete',
      request
    )
    return response.data
  },

  async startManagedPasskeyRegistration() {
    const response = await apiClient.post<PasskeyOptionsResponse>(
      '/auth/passkeys/manage/register/start'
    )
    return response.data
  },

  async completeManagedPasskeyRegistration(request: PasskeyCompleteRequest) {
    await apiClient.post('/auth/passkeys/manage/register/complete', request)
  }
}

// Chỉ các mã nghiệp vụ đã biết mới được chuyển thành nội dung hiển thị cho người dùng.
// Không hiển thị trực tiếp error.message hoặc message tùy ý từ server.
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  ERR_AUTH_INVALID_CREDENTIALS: 'Email hoặc mật khẩu không chính xác.',
  ERR_AUTH_LOGIN_RATE_LIMITED:
    'Bạn đã thử đăng nhập quá nhiều lần. Vui lòng chờ một lúc rồi thử lại.',
  ERR_AUTH_ACCOUNT_BANNED:
    'Tài khoản đang bị khóa. Vui lòng liên hệ bộ phận hỗ trợ.',
  ERR_AUTH_ACCOUNT_PENDING_DELETION:
    'Tài khoản đang trong thời gian chờ xóa. Vui lòng liên hệ bộ phận hỗ trợ để khôi phục.',
  ERR_AUTH_INVALID_REFRESH_TOKEN:
    'Bạn cần đăng nhập lại để tiếp tục sử dụng ứng dụng.',
  ERR_AUTH_REFRESH_TOKEN_REUSED: 'Bạn cần đăng nhập lại để bảo vệ tài khoản.',
  ERR_AUTH_EMAIL_ALREADY_EXISTS:
    'Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác.',
  ERR_AUTH_INVALID_EMAIL: 'Email không đúng định dạng.',
  ERR_AUTH_USERNAME_ALREADY_EXISTS:
    'Tên người dùng này đã được sử dụng. Vui lòng chọn tên khác.',
  ERR_AUTH_INVALID_USERNAME: 'Tên người dùng cần có từ 3 đến 50 ký tự.',
  ERR_AUTH_WEAK_PASSWORD: 'Mật khẩu cần có ít nhất 8 ký tự, gồm chữ và số.',
  ERR_AUTH_INVALID_OTP:
    'Mã xác minh không đúng hoặc đã hết hạn. Vui lòng yêu cầu mã mới.',
  ERR_AUTH_OTP_RATE_LIMITED:
    'Bạn đã yêu cầu mã quá nhiều lần. Vui lòng chờ một lúc rồi thử lại.',
  ERR_AUTH_CURRENT_PASSWORD_INCORRECT: 'Mật khẩu hiện tại không chính xác.',
  ERR_AUTH_PASSWORD_CHANGE_LOCKED:
    'Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau.',
  ERR_AUTH_OAUTH_FAILED:
    'Không thể xác minh đăng nhập. Vui lòng thử lại hoặc chọn cách khác.',
  ERR_AUTH_OAUTH_UNAVAILABLE:
    'Phương thức đăng nhập này chưa khả dụng. Vui lòng chọn cách khác.',
  ERR_AUTH_OAUTH_PROVIDER_UNSUPPORTED:
    'Phương thức đăng nhập này chưa được hỗ trợ.',
  ERR_AUTH_OAUTH_EMAIL_UNAVAILABLE:
    'Nhà cung cấp chưa trả về email đã xác minh. Vui lòng chọn cách khác.',
  ERR_AUTH_OAUTH_EMAIL_MISMATCH:
    'Email từ phương thức đăng nhập không khớp với tài khoản hiện tại.',
  ERR_AUTH_OAUTH_PROVIDER_ALREADY_LINKED:
    'Tài khoản đã liên kết với một tài khoản khác của nhà cung cấp này.',
  ERR_AUTH_OAUTH_LINK_REAUTH_REQUIRED:
    'Hãy đăng nhập bằng phương thức hiện có rồi liên kết tài khoản trong phần Bảo mật.',
  ERR_AUTH_INVALID_PASSKEY:
    'Không thể xác minh passkey. Vui lòng thử lại hoặc dùng cách đăng nhập khác.',
  ERR_AUTH_PASSKEY_UNAVAILABLE:
    'Passkey chưa khả dụng trên thiết bị hoặc môi trường này.'
}

/** Chuyển lỗi kỹ thuật/API thành thông báo ngắn gọn và an toàn cho giao diện. */
export const getAuthErrorMessage = (error: unknown) => {
  if (error instanceof AuthFlowError) {
    return error.message
  }

  if (!isAxiosError<ApiErrorResponse>(error)) {
    return 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.'
  }

  if (!error.response) {
    return 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.'
  }

  const errorCode = error.response.data?.errorCode
  const mappedMessage = errorCode ? AUTH_ERROR_MESSAGES[errorCode] : undefined

  if (mappedMessage) {
    return mappedMessage
  }

  if (error.response.status === 401) {
    return 'Không thể xác minh yêu cầu. Vui lòng thử lại.'
  }

  if (error.response.status === 429) {
    return 'Bạn thao tác quá nhanh. Vui lòng chờ một lúc rồi thử lại.'
  }

  if (error.response.status >= 500) {
    return 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.'
  }

  return 'Thông tin chưa hợp lệ. Vui lòng kiểm tra và thử lại.'
}
