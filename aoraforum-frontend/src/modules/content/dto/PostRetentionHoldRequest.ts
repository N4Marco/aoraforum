export interface PostRetentionHoldRequest {
  id: string
  baseVersion: number
  reason: string
  expiresAt?: string | null
}
