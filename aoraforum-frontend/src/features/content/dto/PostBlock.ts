import type { PostTextSpan } from '@/features/content/dto/PostTextSpan'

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
