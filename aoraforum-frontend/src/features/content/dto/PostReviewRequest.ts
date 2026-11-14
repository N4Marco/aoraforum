export interface PostReviewRequest {
  requestId: string
  baseVersion: number
  revisionId: string
  approve: boolean
  reason?: string | null
}
