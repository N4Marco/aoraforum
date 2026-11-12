import type { PostBody } from '@/modules/content/dto/PostBody'

export interface PostWriteRequest {
  requestId: string
  baseVersion: number
  title: string
  body: PostBody
  categoryId: string
  tagIds: string[]
  spoiler: boolean
}
