import type {
  AccountSession,
  AccountDeletionResponse,
  AccountChallengeRequest,
  RestoreAccountRequest
} from '@/types/account'
import type { AuthSessionResponse, OtpChallengeResponse } from '@/types/auth'
import { apiClient, rawApiClient } from './axios'

export const accountApi = {
  async sessions(): Promise<AccountSession[]> {
    return (
      await apiClient.get<{
        sessions: AccountSession[]
      }>('/auth/account/sessions')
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
    request: AccountChallengeRequest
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
        }
      )
    ).data
  },
  async restoreAccount(
    request: RestoreAccountRequest
  ): Promise<AuthSessionResponse> {
    return (
      await rawApiClient.post<AuthSessionResponse>(
        '/auth/account/restore/complete',
        request
      )
    ).data
  }
}
