import type { PostBody } from '@/features/content/dto/PostBody'

export interface PostWriteRequest {
  requestId: string
  baseVersion: number
  title: string
  body: PostBody
  categoryId: string
  tagIds: string[]
  spoiler: boolean
}
