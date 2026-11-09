import { Directory, File, Paths } from 'expo-file-system'

import type { LocalPostDraft } from '@/types/post'
import { hasPostContent } from '@/utils/post'

const validKey = /^[a-f0-9-]{36}(?:-recovery-[0-9]+)?$/

function directory(userId: string) {
  if (!/^[a-f0-9-]{36}$/.test(userId)) {
    throw new Error('Tài khoản không hợp lệ.')
  }

  const folder = new Directory(Paths.document, 'post-drafts', userId)
  folder.create({ intermediates: true, idempotent: true })
  return folder
}

function file(userId: string, key: string) {
  if (!validKey.test(key)) {
    throw new Error('Bản nháp không hợp lệ.')
  }

  return new File(directory(userId), `${key}.json`)
}

export const postDraftStorage = {
  copyMedia(userId: string, draftId: string, mediaId: string, uri: string) {
    if (!validKey.test(draftId) || !validKey.test(mediaId)) {
      throw new Error('Media không hợp lệ.')
    }

    const folder = new Directory(directory(userId), 'media', draftId)
    folder.create({ intermediates: true, idempotent: true })
    const target = new File(folder, mediaId)
    new File(uri).copy(target)
    return target.uri
  },

  save(userId: string, draft: LocalPostDraft) {
    const target = file(userId, draft.storageKey)
    if (!hasPostContent(draft)) {
      if (target.exists) {
        target.delete()
      }

      return
    }

    if (!target.exists) {
      target.create()
    }

    target.write(JSON.stringify(draft))
  },

  async read(userId: string, key: string): Promise<LocalPostDraft | null> {
    const target = file(userId, key)
    if (!target.exists) {
      return null
    }

    const value = JSON.parse(await target.text()) as LocalPostDraft
    if (
      !value.payload?.body?.blocks ||
      !/^[a-f0-9-]{36}$/.test(value.draftId)
    ) {
      throw new Error('Không đọc được bản nháp.')
    }

    return { ...value, storageKey: key }
  },

  async list(userId: string) {
    const entries = directory(userId)
      .list()
      .filter(
        (entry): entry is File =>
          entry instanceof File && entry.name.endsWith('.json')
      )
    const result: LocalPostDraft[] = []

    for (const entry of entries) {
      try {
        const draft = await this.read(userId, entry.name.slice(0, -5))
        if (draft?.dirty) {
          result.push(draft)
        }
      } catch {
        /* Một file hỏng không ngăn mở các bản nháp khác. */
      }
    }

    return result.sort((left, right) =>
      right.updatedAt.localeCompare(left.updatedAt)
    )
  },

  remove(userId: string, key: string) {
    const target = file(userId, key)
    if (target.exists) {
      target.delete()
    }
  },

  backup(userId: string, draft: LocalPostDraft) {
    const copy = {
      ...draft,
      storageKey: `${draft.draftId}-recovery-${Date.now()}`,
      dirty: true
    }
    this.save(userId, copy)
    return copy
  }
}
