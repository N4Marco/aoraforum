export interface AccountSession {
  id: string
  deviceName: string | null
  lastUsedAt: string
  current: boolean
  expiresAt: string
}

export interface AccountChallengeRequest {
  transactionToken: string
  otp: string
}

export interface AccountDeletionResponse {
  email: string
  restoreUntil: string
}

export interface RestoreAccountRequest extends AccountChallengeRequest {
  installationId?: string | null
}
