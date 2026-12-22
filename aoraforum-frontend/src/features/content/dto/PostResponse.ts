import type { PostAuthorResponse } from '@/features/content/dto/PostAuthorResponse'
import type { PostRetentionHoldResponse } from '@/features/content/dto/PostRetentionHoldResponse'
import type { PostRevisionResponse } from '@/features/content/dto/PostRevisionResponse'
import type { TagResponse } from '@/features/taxonomy/dto/TagResponse'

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
  canManage: boolean
  canReview: boolean
  canDelete: boolean
  canRestore: boolean
  deletedAt: string | null
  restoreUntil: string | null
  retentionHolds: PostRetentionHoldResponse[]
  canFeature: boolean
  canFeatureHome: boolean
  featuredInCategory: boolean
  featuredHome: boolean
  publishedRevision: PostRevisionResponse | null
  pendingRevision: PostRevisionResponse | null
  tags: TagResponse[]
}
