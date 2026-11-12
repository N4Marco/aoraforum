import type { PostAuthorResponse } from '@/modules/content/dto/PostAuthorResponse'
import type { PostRetentionHoldResponse } from '@/modules/content/dto/PostRetentionHoldResponse'
import type { PostRevisionResponse } from '@/modules/content/dto/PostRevisionResponse'
import type { TagResponse } from '@/modules/taxonomy/dto/TagResponse'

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
