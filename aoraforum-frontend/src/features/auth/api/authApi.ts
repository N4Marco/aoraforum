import type { ChallengeTokenRequest } from '@/features/auth/dto/ChallengeTokenRequest'

import type { AuthSessionResponse } from '@/features/auth/dto/AuthSessionResponse'
import type { LoginRequest } from '@/features/auth/dto/LoginRequest'
import type { OtpChallengeResponse } from '@/features/auth/dto/OtpChallengeResponse'
import type { PasswordResetCompleteRequest } from '@/features/auth/dto/PasswordResetCompleteRequest'
import type { PasswordResetStartRequest } from '@/features/auth/dto/PasswordResetStartRequest'
import type { RefreshTokenRequest } from '@/features/auth/dto/RefreshTokenRequest'
import type { RegistrationCompleteRequest } from '@/features/auth/dto/RegistrationCompleteRequest'
import type { RegistrationStartRequest } from '@/features/auth/dto/RegistrationStartRequest'
import { rawApiClient } from '@/shared/api/client'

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
  }
}
