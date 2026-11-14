import type { PostBlock } from '@/features/content/dto/PostBlock'
import type { PostDraftMedia } from '@/features/content/model/types'
import { postBlocksHtml, postStyles } from '@/features/content/lib/postHtml'

import { richEditorScript } from './richEditorScript'

export const editorStyles = `${postStyles}#article{min-height:280px;padding:12px 0;outline:0;caret-color:#ff9c01;}#article:has(>p:only-child>br:only-child):before{content:'Viết nội dung bài viết...';position:absolute;color:#74748a;pointer-events:none;}`

export const createRichEditorSource = (
  blocks: PostBlock[],
  media: Record<string, PostDraftMedia>
) => ({
  baseUrl: 'file:///',
  html: `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>${editorStyles}</style></head><body><article id="article" contenteditable="false">${postBlocksHtml(blocks, media)}</article><script>${richEditorScript}</script></body></html>`
})
