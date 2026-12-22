import type { ChallengeTokenRequest } from '@/features/auth/dto/ChallengeTokenRequest'

import type { AuthSessionResponse } from '@/features/auth/dto/AuthSessionResponse'
import type { ChangePasswordRequest } from '@/features/auth/dto/ChangePasswordRequest'
import type { LoginRequest } from '@/features/auth/dto/LoginRequest'
import type { OAuthProvider } from '@/features/auth/model/types'
import type { OAuthCompleteRequest } from '@/features/auth/dto/OAuthCompleteRequest'
import type { OAuthCompleteResponse } from '@/features/auth/dto/OAuthCompleteResponse'
import type { OAuthLinkRequest } from '@/features/auth/dto/OAuthLinkRequest'
import type { OAuthStartResponse } from '@/features/auth/dto/OAuthStartResponse'
import type { OtpChallengeResponse } from '@/features/auth/dto/OtpChallengeResponse'
import type { PasskeyCompleteRequest } from '@/features/auth/dto/PasskeyCompleteRequest'
import type { PasskeyOptionsResponse } from '@/features/auth/dto/PasskeyOptionsResponse'
import type { PasskeyRegistrationStartRequest } from '@/features/auth/dto/PasskeyRegistrationStartRequest'
import type { PasswordResetCompleteRequest } from '@/features/auth/dto/PasswordResetCompleteRequest'
import type { PasswordResetStartRequest } from '@/features/auth/dto/PasswordResetStartRequest'
import type { RefreshTokenRequest } from '@/features/auth/dto/RefreshTokenRequest'
import type { RegistrationCompleteRequest } from '@/features/auth/dto/RegistrationCompleteRequest'
import type { RegistrationStartRequest } from '@/features/auth/dto/RegistrationStartRequest'
import { apiClient, rawApiClient } from '@/shared/api/client'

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

  async logout(request: RefreshTokenRequest) {
    await rawApiClient.post('/auth/logout', request)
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
      { transactionToken } satisfies ChallengeTokenRequest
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

  async startOAuth(provider: OAuthProvider) {
    const response = await rawApiClient.post<OAuthStartResponse>(
      `/auth/oauth/${provider}/start`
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

  async startManagedOAuth(provider: OAuthProvider) {
    const response = await apiClient.post<OAuthStartResponse>(
      `/auth/oauth/${provider}/manage/start`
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
