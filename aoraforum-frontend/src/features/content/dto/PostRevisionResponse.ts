import type { PostAuthorResponse } from '@/features/content/dto/PostAuthorResponse'
import type { PostBody } from '@/features/content/dto/PostBody'
import type { PostMediaResponse } from '@/features/content/dto/PostMediaResponse'
import type { TagResponse } from '@/features/taxonomy/dto/TagResponse'

export interface PostRevisionResponse {
  id: string
  baseRevisionId: string | null
  number: number
  status: string
  title: string
  body: PostBody
  categoryId: string
  categoryName: string
  tagIds: string[]
  spoiler: boolean
  submittedAt: string | null
  reviewedAt: string | null
  reviewReason: string | null
  media: PostMediaResponse[]
  createdAt: string
  reviewer: PostAuthorResponse | null
  tags: TagResponse[]
}
