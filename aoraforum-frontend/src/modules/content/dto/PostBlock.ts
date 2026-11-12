import type { PostTextSpan } from '@/modules/content/dto/PostTextSpan'
import type { PostBlockType } from '@/types/post'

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
