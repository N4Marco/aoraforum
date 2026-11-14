export interface AccountSessionsResponse {
  sessions: AccountSessionsResponseSession[]
}

export interface AccountSessionsResponseSession {
  id: string
  deviceName: string | null
  lastUsedAt: string
  current: boolean
  expiresAt: string
}
