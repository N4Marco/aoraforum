import type { PostMediaResponse } from '@/features/content/dto/PostMediaResponse'
import type { PostWriteRequest } from '@/features/content/dto/PostWriteRequest'

export type PostSort = 'latest'
export type PostListMode = 'public' | 'mine' | 'review'

export interface PostDraftMedia extends PostMediaResponse {
  localUri?: string
  pending?: boolean
}

export type PostPayload = Omit<
  PostWriteRequest,
  'baseVersion' | 'categoryId'
> & { categoryId: string | null }

export interface PostDraft {
  savedAt: string | null
  baseVersion: number
  payload: PostPayload
  media: Record<string, PostDraftMedia>
}
