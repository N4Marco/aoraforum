import type { PostAuthorResponse } from '@/modules/content/dto/PostAuthorResponse'
import type { PostBody } from '@/modules/content/dto/PostBody'
import type { PostMediaResponse } from '@/modules/content/dto/PostMediaResponse'
import type { TagResponse } from '@/modules/taxonomy/dto/TagResponse'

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
