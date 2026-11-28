import type { PostBody } from '@/features/content/dto/PostBody'

export interface PostWriteRequest {
  baseVersion: number
  title: string
  body: PostBody
  categoryId: string
  tagIds: string[]
  spoiler: boolean
}
