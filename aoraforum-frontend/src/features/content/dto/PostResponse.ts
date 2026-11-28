import type { PostAuthorResponse } from '@/features/content/dto/PostAuthorResponse'
import type { PostRevisionResponse } from '@/features/content/dto/PostRevisionResponse'
import type { TagResponse } from '@/features/taxonomy/dto/TagResponse'
import type { PostReviewClaimResponse } from '@/features/content/dto/PostReviewClaimResponse'

export interface PostResponse {
  id: string
  version: number
  status: string
  categoryId: string
  categoryName: string
  spoiler: boolean
  createdAt: string
  publishedAt: string | null
  updatedAt: string
  author: PostAuthorResponse
  canEdit: boolean
  hasRevisions: boolean
  canReview: boolean
  publishedRevision: PostRevisionResponse | null
  pendingRevision: PostRevisionResponse | null
  tags: TagResponse[]
  reviewClaim?: PostReviewClaimResponse | null
}
