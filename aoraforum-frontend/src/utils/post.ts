import type {
  PostDraft,
  PostBlock,
  PostBlockType,
  PostDetail,
  PostMedia
} from '@/types/post'

export const postStatusLabels: Record<string, string> = {
  DRAFT: 'Bản nháp',
  REVIEWING: 'Chờ duyệt',
  PUBLISHED: 'Đã đăng',
  REJECTED: 'Bị từ chối',
  LOCKED: 'Đã khóa',
  DELETED: 'Đã xóa'
}

export const postStatusColors: Record<string, string> = {
  DRAFT: '#64748b',
  REVIEWING: '#b45309',
  PUBLISHED: '#15803d',
  REJECTED: '#b91c1c',
  LOCKED: '#7e22ce',
  DELETED: '#374151'
}

export function postId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (letter) => {
    const random = Math.floor(Math.random() * 16)
    return (letter === 'x' ? random : (random & 3) | 8).toString(16)
  })
}

export function emptyBlock(type: PostBlockType = 'text'): PostBlock {
  return {
    id: postId(),
    type,
    text: '',
    bold: false,
    italic: false,
    url: null,
    mediaId: null
  }
}

export function emptyDraft(id: string): PostDraft {
  return {
    savedAt: null,
    draftId: id,
    baseVersion: 0,
    updatedAt: new Date().toISOString(),
    payload: {
      title: '',
      body: { blocks: [emptyBlock()] },
      categoryId: null,
      tagIds: [],
      spoiler: false,
      changeSummary: ''
    },
    media: {},
    dirty: false
  }
}

export function draftFromPost(post: PostDetail): PostDraft {
  const revision = post.pendingRevision ?? post.publishedRevision
  if (!revision) {
    return emptyDraft(post.id)
  }

  return {
    draftId: post.id,
    savedAt: post.updatedAt,
    baseVersion: post.version,
    updatedAt: new Date().toISOString(),
    payload: {
      title: revision.title,
      body: revision.body,
      categoryId: post.pendingRevision ? revision.categoryId : post.categoryId,
      tagIds: post.pendingRevision
        ? revision.tagIds
        : post.tags.map((tag) => tag.id),
      spoiler: post.pendingRevision ? revision.spoiler : post.spoiler,
      changeSummary: revision.changeSummary ?? ''
    },
    media: Object.fromEntries(revision.media.map((media) => [media.id, media])),
    dirty: false
  }
}

export function replaceDraftMedia(
  draft: PostDraft,
  mediaId: string,
  attachment: PostMedia
): PostDraft {
  const media = { ...draft.media }
  delete media[mediaId]
  media[attachment.id] = attachment

  const blocks = draft.payload.body.blocks.map((block) =>
    block.mediaId === mediaId ? { ...block, mediaId: attachment.id } : block
  )

  return {
    ...draft,
    payload: { ...draft.payload, body: { blocks } },
    media,
    dirty: true,
    request: undefined
  }
}

export function hasPostContent(draft: PostDraft) {
  return (
    !!draft.payload.title.trim() ||
    draft.payload.body.blocks.some(
      (block) => block.text.trim() || block.mediaId || block.url?.trim()
    )
  )
}

export function diffPostBlocks(before: PostBlock[], after: PostBlock[]) {
  const key = (block: PostBlock) =>
    JSON.stringify([
      block.type,
      block.text,
      block.bold,
      block.italic,
      block.url,
      block.mediaId,
      block.spans,
      block.align,
      block.level,
      block.width
    ])
  const beforeKeys = before.map(key)
  const afterKeys = after.map(key)
  const table = Array.from({ length: before.length + 1 }, () =>
    Array<number>(after.length + 1).fill(0)
  )

  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      table[i][j] =
        beforeKeys[i] === afterKeys[j]
          ? 1 + table[i + 1][j + 1]
          : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }

  const result: { kind: 'same' | 'added' | 'removed'; block: PostBlock }[] = []
  let i = 0
  let j = 0

  while (i < before.length || j < after.length) {
    if (
      i < before.length &&
      j < after.length &&
      beforeKeys[i] === afterKeys[j]
    ) {
      result.push({ kind: 'same', block: after[j++] })
      i++
    } else if (
      j < after.length &&
      (i === before.length || table[i][j + 1] >= table[i + 1][j])
    ) {
      result.push({ kind: 'added', block: after[j++] })
    } else {
      result.push({ kind: 'removed', block: before[i++] })
    }
  }
  return result
}
