import type { PostAuthorResponse } from '@/features/content/dto/PostAuthorResponse'

export interface PostReviewClaimResponse {
  status: string
  reviewer: PostAuthorResponse | null
  canClaim: boolean
  canRelease: boolean
  rejectionReason: string | null
}
