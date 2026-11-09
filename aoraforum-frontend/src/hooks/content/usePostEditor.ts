import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState, BackHandler } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import Toast from 'react-native-toast-message'
import { isAxiosError } from 'axios'

import { postApi, postError } from '@/api/postApi'
import { taxonomyApi } from '@/api/taxonomyApi'
import { postDraftStorage } from '@/storage/postDraftStorage'
import { useAuthStore } from '@/store/authStore'
import type {
  LocalPostDraft,
  PostBlock,
  PostDetail,
  PostLimits,
  PostPayload,
  PostWriteRequest
} from '@/types/post'
import type { Category, Tag, TagGroup } from '@/types/taxonomy'
import {
  draftFromPost,
  emptyBlock,
  emptyDraft,
  hasPostContent,
  postId,
  replaceDraftMedia
} from '@/utils/post'

export default function usePostEditor(id?: string, recovery?: string) {
  const router = useRouter()
  const userId = useAuthStore((state) => state.user?.id)
  const [draftId] = useState(() => id ?? postId())
  const [draft, setDraft] = useState(() => emptyDraft(draftId))
  const current = useRef(draft)
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [groups, setGroups] = useState<TagGroup[]>([])
  const [limits, setLimits] = useState<PostLimits | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [conflict, setConflict] = useState<{
    server: PostDetail
    local: LocalPostDraft
  } | null>(null)
  const [preview, setPreview] = useState(false)
  const writing = useRef(false)

  const replace = useCallback((next: LocalPostDraft) => {
    current.current = next
    setDraft(next)
  }, [])

  const persist = useCallback(
    (value = current.current) => {
      if (!userId || !value.dirty) {
        return true
      }

      try {
        postDraftStorage.save(userId, value)
        return true
      } catch {
        setError(
          'Chưa lưu được nháp trên thiết bị. Vui lòng giữ màn hình này và thử lưu server.'
        )
        return false
      }
    },
    [userId]
  )

  useEffect(() => {
    let active = true

    const initialize = async () => {
      if (!userId) {
        return
      }

      let cached: LocalPostDraft | null = null

      try {
        cached = await postDraftStorage.read(userId, recovery ?? draftId)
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
          replace(cached ?? emptyDraft(draftId))
          return
        }

        const server = await postApi.get(id)
        if (!active) {
          return
        }

        setBlocked(!server.canEdit)
        if (!server.canEdit) {
          setError('Bài này hiện không cho phép chỉnh sửa.')
        }

        if (cached?.dirty) {
          replace(cached)
          if (cached.baseVersion !== server.version || recovery) {
            setConflict({ server, local: cached })
          }
        } else {
          replace(draftFromPost(server))
        }
      } catch (failure) {
        if (!active) {
          return
        }

        if (cached) {
          replace(cached)
        }

        setError(postError(failure))
        if (!cached && id) {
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
  }, [draftId, id, recovery, replace, userId])

  useEffect(() => {
    if (loading || !draft.dirty) {
      return
    }

    const timer = setTimeout(() => persist(), 700)
    return () => clearTimeout(timer)
  }, [draft, loading, persist])

  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        persist()
      }
    })

    return () => {
      listener.remove()
      persist()
    }
  }, [persist])

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          if (!writing.current && persist()) {
            router.back()
          }

          return true
        }
      )
      return () => subscription.remove()
    }, [persist, router])
  )

  const change = (patch: Partial<PostPayload>) => {
    if (writing.current) {
      return
    }

    replace({
      ...current.current,
      payload: { ...current.current.payload, ...patch },
      dirty: true,
      updatedAt: new Date().toISOString(),
      request: undefined
    })
    setError(null)
  }

  const changeBlock = (blockId: string, patch: Partial<PostBlock>) => {
    change({
      body: {
        blocks: current.current.payload.body.blocks.map((block) =>
          block.id === blockId ? { ...block, ...patch } : block
        )
      }
    })
  }

  const addBlock = (type: PostBlock['type']) => {
    if (current.current.payload.body.blocks.length >= 200) {
      setError('Tối đa 200 đoạn nội dung.')
      return
    }

    change({
      body: {
        blocks: [...current.current.payload.body.blocks, emptyBlock(type)]
      }
    })
  }

  const removeBlock = (blockId: string) => {
    change({
      body: {
        blocks: current.current.payload.body.blocks.filter(
          (block) => block.id !== blockId
        )
      }
    })
  }

  const moveBlock = (index: number, direction: -1 | 1) => {
    const blocks = [...current.current.payload.body.blocks]
    const target = index + direction
    if (target < 0 || target >= blocks.length) {
      return
    }

    const block = blocks[index]
    blocks[index] = blocks[target]
    blocks[target] = block
    change({ body: { blocks } })
  }

  const chooseMedia = async () => {
    if (writing.current || busy || !userId) {
      return
    }

    setBusy(true)

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        quality: 1
      })
      if (result.canceled) {
        return
      }

      const asset = result.assets[0]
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

      const blocks = current.current.payload.body.blocks
      const count = blocks.filter((block) => block.mediaId).length
      if (
        count >= (limits?.maxCount ?? 10) ||
        (video &&
          blocks.filter((block) => block.type === 'video').length >=
            (limits?.maxVideoCount ?? 1))
      ) {
        throw new Error('Đã đạt giới hạn media cho bài viết.')
      }

      const maximum = video
        ? (limits?.maxVideoBytes ?? 209_715_200)
        : (limits?.maxImageBytes ?? 10_485_760)
      if (asset.fileSize && asset.fileSize > maximum) {
        throw new Error('File vượt dung lượng cho phép.')
      }

      const mediaId = postId()
      const localUri = postDraftStorage.copyMedia(
        userId,
        draftId,
        mediaId,
        asset.uri
      )
      const block = { ...emptyBlock(video ? 'video' : 'image'), mediaId }
      replace({
        ...current.current,
        payload: {
          ...current.current.payload,
          body: { blocks: [...blocks, block] }
        },
        media: {
          ...current.current.media,
          [mediaId]: {
            id: mediaId,
            type: video ? 'VIDEO' : 'IMAGE',
            url: localUri,
            mimeType: mime,
            sizeBytes: asset.fileSize ?? 0,
            localUri,
            pending: true
          }
        },
        dirty: true,
        request: undefined,
        updatedAt: new Date().toISOString()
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
        persist()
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
      persist()

      const saved = await postApi.write(draftId, request, submit)
      const next = draftFromPost(saved)
      replace(next)

      try {
        postDraftStorage.save(userId, next)
        if (recovery) {
          postDraftStorage.remove(userId, recovery)
        }
      } catch {
        setError(
          'Nội dung đã lưu server, nhưng chưa cập nhật được nháp trên thiết bị.'
        )
      }

      let message = 'Đã lưu nháp trên server'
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

      persist()
      if (isAxiosError(failure) && failure.response?.status === 409) {
        try {
          const server = await postApi.get(draftId)
          setConflict({ server, local: current.current })
          postDraftStorage.backup(userId, current.current)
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

    try {
      postDraftStorage.backup(userId, conflict.local)
    } catch {
      setError(
        'Chưa giữ được bản khôi phục. Kiểm tra dung lượng trống rồi thử lại.'
      )
      return
    }

    if (keepLocal) {
      replace({
        ...conflict.local,
        baseVersion: conflict.server.version,
        storageKey: draftId,
        dirty: true,
        request: undefined,
        updatedAt: new Date().toISOString()
      })
    } else {
      const next = draftFromPost(conflict.server)
      replace(next)
      try {
        postDraftStorage.save(userId, next)
      } catch {
        setError('Đã tải bản server nhưng chưa cập nhật được cache nháp.')
      }
    }

    setBlocked(!conflict.server.canEdit)
    setConflict(null)
  }

  const back = () => {
    if (writing.current || busy || !persist()) {
      return
    }

    if (current.current.dirty && hasPostContent(current.current)) {
      Toast.show({ type: 'info', text1: 'Đã giữ nháp trên thiết bị' })
    }

    router.back()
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
    setPreview,
    change,
    changeBlock,
    addBlock,
    removeBlock,
    moveBlock,
    chooseMedia,
    save,
    back,
    resolveConflict
  }
}
