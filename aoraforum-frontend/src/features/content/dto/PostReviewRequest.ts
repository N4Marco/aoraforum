export interface PostReviewRequest {
  baseVersion: number
  revisionId: string
  approve: boolean
  reason?: string | null
}
