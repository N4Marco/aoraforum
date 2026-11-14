import type { PostMediaResponse } from '@/features/content/dto/PostMediaResponse'
import type { PostWriteRequest } from '@/features/content/dto/PostWriteRequest'

export type PostSort = 'latest'

export type PostListMode = 'public' | 'mine' | 'review'

export type PostAction = 'delete' | 'restore'

export interface PostDraftMedia extends PostMediaResponse {
  localUri?: string
  pending?: boolean
}

export type PostPayload = Omit<
  PostWriteRequest,
  'requestId' | 'baseVersion' | 'categoryId'
> & { categoryId: string | null }

export interface PostDraft {
  savedAt: string | null
  baseVersion: number
  payload: PostPayload
  media: Record<string, PostDraftMedia>
  request?: { kind: 'draft' | 'submit'; payload: PostWriteRequest }
}
