export interface AccountSession {
  id: string
  deviceName: string | null
  lastUsedAt: string
  current: boolean
}

export interface AccountChallengeRequest {
  transactionToken: string
  otp: string
}

export interface RestoreAccountRequest extends AccountChallengeRequest {
  installationId?: string | null
}
