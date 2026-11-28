import type { PostDraft, PostDraftMedia } from '@/features/content/model/types'
import type { PostBlockType, PostBlock } from '@/features/content/dto/PostBlock'

import type { PostResponse } from '@/features/content/dto/PostResponse'

export const postStatusLabels: Record<string, string> = {
  DRAFT: 'Bản nháp',
  REVIEWING: 'Chờ duyệt',
  PUBLISHED: 'Đã đăng',
  REJECTED: 'Bị từ chối'
}

export const postStatusColors: Record<string, string> = {
  DRAFT: '#64748b',
  REVIEWING: '#b45309',
  PUBLISHED: '#15803d',
  REJECTED: '#b91c1c'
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

export function emptyDraft(): PostDraft {
  return {
    savedAt: null,
    baseVersion: 0,
    payload: {
      title: '',
      body: { blocks: [emptyBlock()] },
      categoryId: null,
      tagIds: [],
      spoiler: false
    },
    media: {}
  }
}

export function draftFromPost(post: PostResponse): PostDraft {
  const revision = post.pendingRevision ?? post.publishedRevision
  if (!revision) {
    return emptyDraft()
  }

  return {
    savedAt: post.updatedAt,
    baseVersion: post.version,
    payload: {
      title: revision.title,
      body: revision.body,
      categoryId: post.pendingRevision ? revision.categoryId : post.categoryId,
      tagIds: post.pendingRevision
        ? revision.tagIds
        : post.tags.map((tag) => tag.id),
      spoiler: post.pendingRevision ? revision.spoiler : post.spoiler
    },
    media: Object.fromEntries(revision.media.map((media) => [media.id, media]))
  }
}

export function replaceDraftMedia(
  draft: PostDraft,
  mediaId: string,
  attachment: PostDraftMedia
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
    media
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
