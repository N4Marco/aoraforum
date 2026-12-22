import type {
  AccountSessionsResponse,
  AccountSessionsResponseSession
} from '@/features/auth/dto/AccountSessionsResponse'
import type { AccountRestoreStartRequest } from '@/features/auth/dto/AccountRestoreStartRequest'

import type { AccountDeletionResponse } from '@/features/auth/dto/AccountDeletionResponse'
import type { AccountDeletionRequest } from '@/features/auth/dto/AccountDeletionRequest'
import type { AccountRestoreRequest } from '@/features/auth/dto/AccountRestoreRequest'
import type { AuthSessionResponse } from '@/features/auth/dto/AuthSessionResponse'
import type { OtpChallengeResponse } from '@/features/auth/dto/OtpChallengeResponse'
import { apiClient, rawApiClient } from '@/shared/api/client'

export const accountApi = {
  async sessions(): Promise<AccountSessionsResponseSession[]> {
    return (
      await apiClient.get<AccountSessionsResponse>('/auth/account/sessions')
    ).data.sessions
  },
  async revokeSession(id: string): Promise<void> {
    await apiClient.delete(`/auth/account/sessions/${id}`)
  },
  async requestDeletion(): Promise<OtpChallengeResponse> {
    return (
      await apiClient.post<OtpChallengeResponse>('/auth/account/delete/start')
    ).data
  },
  async confirmDeletion(
    request: AccountDeletionRequest
  ): Promise<AccountDeletionResponse> {
    return (
      await apiClient.post<AccountDeletionResponse>(
        '/auth/account/delete/complete',
        request
      )
    ).data
  },
  async requestRestore(email: string): Promise<OtpChallengeResponse> {
    return (
      await rawApiClient.post<OtpChallengeResponse>(
        '/auth/account/restore/start',
        {
          email
        } satisfies AccountRestoreStartRequest
      )
    ).data
  },
  async restoreAccount(
    request: AccountRestoreRequest
  ): Promise<AuthSessionResponse> {
    return (
      await rawApiClient.post<AuthSessionResponse>(
        '/auth/account/restore/complete',
        request
      )
    ).data
  }
}
