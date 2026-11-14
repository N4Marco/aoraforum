import type { PostBlock } from '@/features/content/dto/PostBlock'

export interface RichEditorSelection {
  blockId?: string | null
  media?: boolean
  caption?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strikeThrough?: boolean
  top?: number | null
  blockType?: PostBlock['type'] | null
  align?: 'left' | 'center' | 'right' | null
  level?: number | null
  width?: number | null
  fontSize?: number | null
  color?: string | null
  link?: boolean
  canUndo?: boolean
  canRedo?: boolean
}

export type RichEditorDialogKind = 'link' | 'youtube' | 'caption'
