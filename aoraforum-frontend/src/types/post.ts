import type { Tag } from './taxonomy'

export type PostListMode = 'public' | 'mine' | 'review'

export type PostAction = 'lock' | 'unlock' | 'delete'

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

export interface PostTextSpan {
  text: string
  bold: boolean
  italic: boolean
  underline: boolean
  strike: boolean
  color?: string | null
  fontSize?: number | null
  url?: string | null
}

export interface PostBlock {
  id: string
  type: PostBlockType
  text: string
  bold: boolean
  italic: boolean
  url: string | null
  mediaId: string | null
  spans?: PostTextSpan[] | null
  align?: 'left' | 'center' | 'right' | null
  level?: number | null
  width?: number | null
}

export interface PostMedia {
  id: string
  type: 'IMAGE' | 'VIDEO'
  url: string
  mimeType: string
  sizeBytes: number
  localUri?: string
  pending?: boolean
}

export interface PostAuthor {
  id: string | null
  displayName: string
  avatarUrl: string | null
}

export interface PostUploadResponse {
  id: string
  uploadUrl: string | null
}

export interface PostRevision {
  id: string
  number: number
  status: string
  title: string
  body: { blocks: PostBlock[] }
  categoryId: string
  tagIds: string[]
  spoiler: boolean
  changeSummary: string | null
  submittedLevel: string | null
  submittedAt: string | null
  reviewedAt: string | null
  reviewReason: string | null
  media: PostMedia[]
}

export interface PostDetail {
  id: string
  version: number
  status: string
  categoryId: string
  categoryName: string
  spoiler: boolean
  createdAt: string
  publishedAt: string | null
  author: PostAuthor
  canEdit: boolean
  canReview: boolean
  canLock: boolean
  canUnlock: boolean
  canDelete: boolean
  interactive: boolean
  canFeature: boolean
  canFeatureHome: boolean
  featuredInCategory: boolean
  featuredHome: boolean
  publishedRevision: PostRevision | null
  pendingRevision: PostRevision | null
  tags: Tag[]
}

export interface PostSummary {
  id: string
  version: number
  status: string
  title: string
  excerpt: string
  categoryId: string
  categoryName: string
  spoiler: boolean
  author: PostAuthor
  createdAt: string
  publishedAt: string | null
  revisionStatus: string
  thumbnail: (Omit<PostMedia, 'id'> & { id: string | null }) | null
  mediaCount: number
}

export interface PostPage {
  items: PostSummary[]
  nextCursor: string | null
}

export interface PostPayload {
  title: string
  body: { blocks: PostBlock[] }
  categoryId: string | null
  tagIds: string[]
  spoiler: boolean
  changeSummary: string
}

export interface PostWriteRequest extends Omit<PostPayload, 'categoryId'> {
  categoryId: string
  requestId: string
  baseVersion: number
}

export interface LocalPostDraft {
  draftId: string
  baseVersion: number
  updatedAt: string
  payload: PostPayload
  media: Record<string, PostMedia>
  dirty: boolean
  storageKey: string
  request?: { kind: 'draft' | 'submit'; payload: PostWriteRequest }
}

export interface PostLimits {
  maxCount: number
  maxImageBytes: number
  maxVideoCount: number
  maxVideoBytes: number
}
