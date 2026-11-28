import type { PostAuthorResponse } from '@/features/content/dto/PostAuthorResponse'
import type { PostBody } from '@/features/content/dto/PostBody'
import type { PostMediaResponse } from '@/features/content/dto/PostMediaResponse'
import type { PostThumbnailResponse } from '@/features/content/dto/PostThumbnailResponse'
import type { TagResponse } from '@/features/taxonomy/dto/TagResponse'
import type { PostReviewClaimResponse } from '@/features/content/dto/PostReviewClaimResponse'

export interface PostSummaryResponse {
  id: string
  status: string
  title: string
  excerpt: string
  categoryName: string
  spoiler: boolean
  author: PostAuthorResponse
  createdAt: string
  publishedAt: string | null
  updatedAt: string
  revisionStatus: string
  thumbnail: PostThumbnailResponse | null
  mediaCount: number
  preview: PostBody
  hasMoreContent: boolean
  previewMedia: PostMediaResponse[]
  submittedAt: string | null
  revision: boolean
  tags: TagResponse[]
  reviewClaim?: PostReviewClaimResponse | null
}
