import type { PostMediaResponse } from '@/modules/content/dto/PostMediaResponse'
import type { PostWriteRequest } from '@/modules/content/dto/PostWriteRequest'

export type PostSort = 'latest'

export type PostListMode = 'public' | 'mine' | 'review'

export type PostAction = 'delete' | 'restore'

export type PostBlockType =
  | 'text'
  | 'heading'
  | 'quote'
  | 'bullet'
  | 'ordered'
  | 'link'
  | 'image'
  | 'video'
  | 'youtube'
  | 'divider'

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
