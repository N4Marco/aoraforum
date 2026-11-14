import type { PostBlock } from '@/features/content/dto/PostBlock'
import type { PostDraftMedia } from '@/features/content/model/types'
import type { PostTextSpan } from '@/features/content/dto/PostTextSpan'

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }
    return entities[character]
  })
}

export function youtubeId(value: string | null) {
  if (!value) {
    return null
  }

  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    let id: string | null = null
    if (host === 'youtu.be' && /^\/[a-zA-Z0-9_-]{11}\/?$/.test(url.pathname)) {
      id = url.pathname.slice(1, 12)
    } else if (
      ['youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)
    ) {
      if (/^\/watch\/?$/.test(url.pathname)) {
        id = url.searchParams.get('v')
      } else if (
        /^\/(embed|shorts|live)\/[a-zA-Z0-9_-]{11}\/?$/.test(url.pathname)
      ) {
        id = url.pathname.split('/')[2]
      }
    }

    return /^https?:$/.test(url.protocol) &&
      !url.username &&
      !url.password &&
      id &&
      /^[a-zA-Z0-9_-]{11}$/.test(id)
      ? id
      : null
  } catch {
    return null
  }
}

function safeLink(value?: string | null) {
  return value && /^https?:\/\//i.test(value) ? escapeHtml(value) : null
}

function spanHtml(span: PostTextSpan) {
  const styles: string[] = []
  if (span.bold) {
    styles.push('font-weight:700')
  }
  if (span.italic) {
    styles.push('font-style:italic')
  }
  if (span.underline || span.strike) {
    const decoration = [
      span.underline ? 'underline' : '',
      span.strike ? 'line-through' : ''
    ]
    styles.push(`text-decoration:${decoration.join(' ').trim()}`)
  }
  if (span.color && /^#[a-fA-F0-9]{6}$/.test(span.color)) {
    styles.push(`color:${span.color}`)
  }
  if (span.fontSize && span.fontSize >= 12 && span.fontSize <= 32) {
    styles.push(`font-size:${span.fontSize}px`)
  }

  const text = escapeHtml(span.text)
  const link = safeLink(span.url)
  const content = link
    ? `<a href="${link}" style="${styles.join(';')}">${text}</a>`
    : text
  return `<span style="${styles.join(';')}">${content}</span>`
}

function textHtml(block: PostBlock) {
  if (block.spans?.length) {
    return block.spans.map(spanHtml).join('') || '<br>'
  }

  let text = escapeHtml(block.text)
  if (block.bold) {
    text = `<strong>${text}</strong>`
  }
  if (block.italic) {
    text = `<em>${text}</em>`
  }

  const link = block.type === 'link' ? safeLink(block.url) : null
  return link ? `<a href="${link}">${text || link}</a>` : text || '<br>'
}

export function postBlocksHtml(
  blocks: PostBlock[],
  media: Record<string, PostDraftMedia>
) {
  let list: 'ul' | 'ol' | null = null
  let html = ''

  for (const block of blocks) {
    let nextList: 'ul' | 'ol' | null = null
    if (block.type === 'bullet') {
      nextList = 'ul'
    } else if (block.type === 'ordered') {
      nextList = 'ol'
    }
    if (list !== nextList) {
      if (list) {
        html += `</${list}>`
      }
      if (nextList) {
        html += `<${nextList}>`
      }
      list = nextList
    }

    const align = ['left', 'center', 'right'].includes(block.align ?? '')
      ? block.align
      : 'left'
    const attributes = `data-id="${escapeHtml(block.id)}" data-type="${escapeHtml(block.type)}" style="text-align:${align}"`
    const content = textHtml(block)

    if (list) {
      html += `<li ${attributes}>${content}</li>`
    } else if (block.type === 'divider') {
      html += `<div ${attributes} contenteditable="false" class="divider"><hr></div>`
    } else if (['image', 'video', 'youtube'].includes(block.type)) {
      const attachment = block.mediaId ? media[block.mediaId] : undefined
      const id = block.type === 'youtube' ? youtubeId(block.url) : null
      const width = Math.max(25, Math.min(100, block.width ?? 100))
      const source = attachment?.url ?? ''
      const validSource = /^(https?:|file:|content:|blob:)/i.test(source)
        ? escapeHtml(source)
        : ''
      let visual = '<div class="missing">Media không còn khả dụng</div>'

      if (id) {
        visual = `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="YouTube"><span class="play">▶</span>`
      } else if (block.type === 'image' && validSource) {
        visual = `<img src="${validSource}" alt="${escapeHtml(block.text)}">`
      } else if (block.type === 'video' && validSource) {
        visual = `<video src="${validSource}" controls playsinline preload="metadata"></video>`
      }

      visual +=
        '<div class="media-tools"><button type="button" data-action="up" aria-label="Đưa lên">↑</button><button type="button" data-action="down" aria-label="Đưa xuống">↓</button><button type="button" data-action="remove" aria-label="Xóa media">×</button></div>'

      const caption = block.text
        ? `<figcaption>${escapeHtml(block.text)}</figcaption>`
        : ''
      let margin = ''
      if (align === 'center') {
        margin = 'margin:auto'
      } else if (align === 'right') {
        margin = 'margin-left:auto'
      }

      html += `<figure ${attributes} data-media-id="${escapeHtml(block.mediaId ?? '')}" data-url="${escapeHtml(block.url ?? '')}" data-width="${width}" contenteditable="false"><div class="visual" style="width:${width}%;${margin}">${visual}</div>${caption}</figure>`
    } else if (block.type === 'heading') {
      const level = Math.max(1, Math.min(3, block.level ?? 2))
      html += `<h${level} ${attributes}>${content}</h${level}>`
    } else if (block.type === 'quote') {
      html += `<blockquote ${attributes}>${content}</blockquote>`
    } else {
      const url =
        block.type === 'link'
          ? ` data-url="${escapeHtml(block.url ?? '')}"`
          : ''
      html += `<p ${attributes}${url}>${content}</p>`
    }
  }

  return html + (list ? `</${list}>` : '')
}

export const postStyles = `
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: transparent; color: #eeeef5; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 16px; line-height: 1.7; overflow-wrap: anywhere; }
  #article { min-height: 20px; }
  p, blockquote, li, h1, h2, h3 { white-space: pre-wrap; }
  p { margin: 0 0 16px; min-height: 1.7em; }
  h1, h2, h3 { font-weight: 700; line-height: 1.4; margin: 28px 0 16px; }
  h1 { font-size: 28px; } h2 { font-size: 23px; } h3 { font-size: 20px; }
  ul, ol { padding-left: 26px; margin: 0 0 18px; } li { margin: 5px 0; }
  blockquote { margin: 16px 0; padding: 6px 0 6px 18px; border-left: 3px solid #ff9c01; color: #cdcde0; }
  a { color: #60a5fa; text-decoration: underline; }
  figure { margin: 24px 0; position: relative; }
  .visual { position: relative; } img { display: block; width: 100%; height: auto; border-radius: 12px; }
  iframe, video { display: block; width: 100%; aspect-ratio: 16/9; border: 0; border-radius: 12px; background: #090910; }
  figcaption { color: #aaaabd; font-size: 13px; text-align: center; margin-top: 8px; }
  hr { border: 0; border-top: 1px solid #454559; margin: 28px auto; width: 75%; }
  .missing { padding: 24px; background: #232336; color: #aaaabd; border-radius: 12px; text-align: center; }
  .play { position: absolute; left: 50%; top: 50%; transform: translate(-50%,-50%); padding: 10px 20px; border-radius: 12px; color: white; background: #e62222; }
  .media-tools { display: flex; gap: 8px; position: absolute; top: 8px; right: 8px; z-index: 2; }
  .media-tools button { width: 34px; height: 34px; border: 1px solid #555568; border-radius: 50%; color: white; background: #161622de; font-size: 21px; }
  [data-selected] .visual::after { content: ''; position: absolute; inset: 0; border: 2px solid #ff9c01; border-radius: 12px; pointer-events: none; z-index: 1; }
`
