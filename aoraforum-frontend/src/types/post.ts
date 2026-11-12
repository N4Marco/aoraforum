import type { Tag } from './taxonomy'

export type PostSort = 'latest' | 'trending24h' | 'trending7d'

export type PostListMode = 'public' | 'mine' | 'review'

export type PostAction = 'lock' | 'unlock' | 'delete' | 'restore'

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
  baseRevisionId: string | null
  number: number
  status: string
  title: string
  body: { blocks: PostBlock[] }
  categoryId: string
  categoryName: string
  tags: Tag[]
  tagIds: string[]
  spoiler: boolean
  changeSummary: string | null
  submittedLevel: string | null
  submittedAt: string | null
  reviewedAt: string | null
  reviewReason: string | null
  media: PostMedia[]
  createdAt: string
  reviewer: PostAuthor | null
}

export interface PostDetail {
  updatedAt: string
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
  hasRevisions: boolean
  canManage: boolean
  canReview: boolean
  canLock: boolean
  canUnlock: boolean
  canDelete: boolean
  canRestore: boolean
  deletedAt: string | null
  retentionHolds: {
    id: string
    reason: string
    createdAt: string
    expiresAt: string | null
  }[]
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
  tags: Tag[]
  updatedAt: string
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
  preview: { blocks: PostBlock[] }
  hasMoreContent: boolean
  previewMedia: PostMedia[]
  submittedLevel: string | null
  submittedAt: string | null
  revision: boolean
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

export interface PostDraft {
  savedAt: string | null
  draftId: string
  baseVersion: number
  updatedAt: string
  payload: PostPayload
  media: Record<string, PostMedia>
  dirty: boolean
  request?: { kind: 'draft' | 'submit'; payload: PostWriteRequest }
}

export interface PostLimits {
  maxCount: number
  maxImageBytes: number
  maxVideoCount: number
  maxVideoBytes: number
}
