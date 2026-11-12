import type { PostAuthorResponse } from '@/modules/content/dto/PostAuthorResponse'
import type { PostBody } from '@/modules/content/dto/PostBody'
import type { PostMediaResponse } from '@/modules/content/dto/PostMediaResponse'
import type { PostThumbnailResponse } from '@/modules/content/dto/PostThumbnailResponse'
import type { TagResponse } from '@/modules/taxonomy/dto/TagResponse'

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
}
