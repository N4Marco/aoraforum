import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import Toast from 'react-native-toast-message'
import { isAxiosError } from 'axios'

import { postApi, postError } from '@/features/content/api/postApi'
import { taxonomyApi } from '@/features/taxonomy/api/taxonomyApi'
import { useAuthStore } from '@/features/auth/model/authStore'
import type {
  PostDraft,
  PostDraftMedia,
  PostPayload
} from '@/features/content/model/types'
import type { PostResponse } from '@/features/content/dto/PostResponse'
import type { PostLimitsResponse } from '@/features/content/dto/PostLimitsResponse'
import type { PostWriteRequest } from '@/features/content/dto/PostWriteRequest'
import type { CategoryResponse } from '@/features/taxonomy/dto/CategoryResponse'
import type { TagResponse } from '@/features/taxonomy/dto/TagResponse'
import type { TagGroupResponse } from '@/features/taxonomy/dto/TagGroupResponse'
import {
  draftFromPost,
  emptyBlock,
  emptyDraft,
  hasPostContent,
  postId,
  replaceDraftMedia
} from '@/features/content/lib/post'

export default function usePostEditor(id?: string) {
  const router = useRouter()
  const userId = useAuthStore((state) => state.user?.id)
  const [draftId] = useState(() => id ?? postId())
  const [draft, setDraft] = useState(() => emptyDraft())
  const current = useRef(draft)
  const [categories, setCategories] = useState<CategoryResponse[]>([])
  const [tags, setTags] = useState<TagResponse[]>([])
  const [groups, setGroups] = useState<TagGroupResponse[]>([])
  const [limits, setLimits] = useState<PostLimitsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [conflict, setConflict] = useState<{
    server: PostResponse
    local: PostDraft
  } | null>(null)
  const [preview, setPreview] = useState(false)
  const [postDate, setPostDate] = useState<string | null>(null)
  const writing = useRef(false)

  const replace = useCallback((next: PostDraft) => {
    current.current = next
    setDraft(next)
  }, [])

  useEffect(() => {
    let active = true

    const initialize = async () => {
      if (!userId) {
        return
      }

      try {
        const [nextCategories, nextTags, nextGroups, nextLimits] =
          await Promise.all([
            taxonomyApi.categories(),
            taxonomyApi.tags(),
            taxonomyApi.tagGroups(),
            postApi.limits()
          ])
        if (!active) {
          return
        }

        setCategories(nextCategories)
        setTags(nextTags)
        setGroups(nextGroups)
        setLimits(nextLimits)

        if (!id) {
          replace(emptyDraft())
          return
        }

        const server = await postApi.get(id)
        if (!active) {
          return
        }

        setPostDate(server.publishedAt ?? server.createdAt)
        setBlocked(!server.canEdit)
        if (!server.canEdit) {
          setError(
            server.pendingRevision?.status === 'REVIEWING'
              ? 'Bài viết đang chờ duyệt, không thể chỉnh sửa đến khi có kết quả.'
              : 'Bài này hiện không cho phép chỉnh sửa.'
          )
        }

        replace(draftFromPost(server))
      } catch (failure) {
        if (!active) {
          return
        }

        setError(postError(failure))
        if (id) {
          setBlocked(true)
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void initialize()

    return () => {
      active = false
    }
  }, [draftId, id, replace, userId])

  const change = (patch: Partial<PostPayload>) => {
    if (writing.current) {
      return
    }

    replace({
      ...current.current,
      payload: { ...current.current.payload, ...patch },
      request: undefined
    })
    setError(null)
  }

  const chooseMedia = async (afterId?: string) => {
    if (writing.current || busy || !userId) {
      return
    }

    setBusy(true)
    setError(null)

    try {
      const existing = current.current.payload.body.blocks
      const remaining = Math.min(
        (limits?.maxCount ?? 10) -
          existing.filter((block) => block.mediaId).length,
        199 - existing.length
      )
      if (remaining <= 0) {
        throw new Error(
          'Đã đạt giới hạn media hoặc đoạn nội dung cho bài viết.'
        )
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsMultipleSelection: true,
        orderedSelection: true,
        selectionLimit: remaining,
        quality: 1
      })
      if (result.canceled) {
        return
      }

      const blocks = current.current.payload.body.blocks
      const index = blocks.findIndex((item) => item.id === afterId)
      const position = index < 0 ? blocks.length : index + 1
      const trailingBlock = position === blocks.length ? 1 : 0
      if (blocks.length + result.assets.length + trailingBlock > 200) {
        throw new Error('Tối đa 200 đoạn nội dung.')
      }

      const count = blocks.filter((block) => block.mediaId).length
      if (
        count + result.assets.length > (limits?.maxCount ?? 10) ||
        blocks.filter((block) => block.type === 'video').length +
          result.assets.filter((asset) => asset.type === 'video').length >
          (limits?.maxVideoCount ?? 1)
      ) {
        throw new Error('Đã đạt giới hạn media cho bài viết.')
      }

      const media: Record<string, PostDraftMedia> = { ...current.current.media }
      const selectedBlocks = result.assets.map((asset) => {
        const video = asset.type === 'video'
        const mime = asset.mimeType ?? (video ? 'video/mp4' : 'image/jpeg')
        if (
          ![
            'image/jpeg',
            'image/png',
            'image/webp',
            'video/mp4',
            'video/quicktime'
          ].includes(mime)
        ) {
          throw new Error('Chọn ảnh JPEG/PNG/WebP hoặc video MP4/MOV.')
        }

        const maximum = video
          ? (limits?.maxVideoBytes ?? 209_715_200)
          : (limits?.maxImageBytes ?? 10_485_760)
        if (asset.fileSize && asset.fileSize > maximum) {
          throw new Error('File vượt dung lượng cho phép.')
        }

        const mediaId = postId()
        media[mediaId] = {
          id: mediaId,
          type: video ? 'VIDEO' : 'IMAGE',
          url: asset.uri,
          mimeType: mime,
          sizeBytes: asset.fileSize ?? 0,
          localUri: asset.uri,
          pending: true
        }
        return {
          ...emptyBlock(video ? 'video' : 'image'),
          mediaId,
          align: 'center' as const,
          width: video ? 100 : 75
        }
      })
      const nextBlocks = [...blocks]
      nextBlocks.splice(position, 0, ...selectedBlocks)
      if (trailingBlock) {
        nextBlocks.push(emptyBlock())
      }

      replace({
        ...current.current,
        payload: {
          ...current.current.payload,
          body: { blocks: nextBlocks }
        },
        media,
        request: undefined
      })
    } catch (failure) {
      setError(postError(failure))
    } finally {
      setBusy(false)
    }
  }

  const save = async (submit: boolean) => {
    if (writing.current || busy || blocked || conflict || !userId) {
      return
    }

    if (!hasPostContent(current.current)) {
      setError('Chưa có nội dung để lưu.')
      return
    }

    const categoryId = current.current.payload.categoryId
    if (!categoryId) {
      setError('Chọn chuyên mục trước khi lưu hoặc gửi bài.')
      return
    }

    writing.current = true
    setBusy(true)
    setError(null)

    try {
      for (const block of [...current.current.payload.body.blocks]) {
        if (!block.mediaId) {
          continue
        }

        const attachment = current.current.media[block.mediaId]
        if (!attachment?.pending) {
          continue
        }

        const uploaded = await postApi.upload(attachment, categoryId)
        replace(
          replaceDraftMedia(current.current, attachment.id, {
            ...uploaded,
            localUri: attachment.localUri
          })
        )
      }

      const value = current.current
      const kind = submit ? 'submit' : 'draft'
      const request: PostWriteRequest =
        value.request?.kind === kind
          ? value.request.payload
          : {
              ...value.payload,
              categoryId,
              baseVersion: value.baseVersion,
              requestId: postId()
            }
      replace({ ...value, request: { kind, payload: request } })

      const saved = await postApi.write(draftId, request, submit)
      setPostDate(saved.publishedAt ?? saved.createdAt)
      const next = draftFromPost(saved)
      replace(next)

      let message = 'Đã lưu nháp'
      if (submit) {
        message =
          saved.status === 'PUBLISHED' && !saved.pendingRevision
            ? 'Đã đăng bài'
            : 'Đã gửi bài vào hàng chờ duyệt'
      }

      Toast.show({ type: 'success', text1: message })
      if (submit) {
        router.replace({ pathname: '/post', params: { id: saved.id } })
      }
    } catch (failure) {
      if (
        isAxiosError<{ errorCode?: string }>(failure) &&
        failure.response?.data.errorCode === 'ERR_POST_MEDIA_INVALID'
      ) {
        let restored = current.current
        for (const block of [...restored.payload.body.blocks]) {
          const attachment = block.mediaId
            ? restored.media[block.mediaId]
            : undefined
          if (!attachment?.localUri) {
            continue
          }

          restored = replaceDraftMedia(restored, attachment.id, {
            ...attachment,
            id: postId(),
            pending: true,
            url: attachment.localUri
          })
        }

        replace(restored)
      }

      if (isAxiosError(failure) && failure.response?.status === 409) {
        try {
          const server = await postApi.get(draftId)
          setConflict({ server, local: current.current })
        } catch {
          setError(postError(failure))
        }
      } else {
        setError(postError(failure))
      }
    } finally {
      writing.current = false
      setBusy(false)
    }
  }

  const resolveConflict = (keepLocal: boolean) => {
    if (!conflict || !userId) {
      return
    }

    setError(null)

    if (keepLocal) {
      replace({
        ...conflict.local,
        baseVersion: conflict.server.version,
        request: undefined
      })
    } else {
      const next = draftFromPost(conflict.server)
      replace(next)
    }

    setBlocked(!conflict.server.canEdit)
    setPostDate(conflict.server.publishedAt ?? conflict.server.createdAt)
    setConflict(null)
  }

  const back = () => {
    if (!writing.current && !busy) {
      router.back()
    }
  }

  return {
    draft,
    categories,
    tags,
    groups,
    limits,
    loading,
    busy,
    blocked,
    error,
    conflict,
    preview,
    postDate,
    setPreview,
    change,
    chooseMedia,
    save,
    back,
    resolveConflict
  }
}
