import { useCallback, useRef, useState } from 'react'
import { useFocusEffect, useRouter } from 'expo-router'
import { isAxiosError } from 'axios'
import Toast from 'react-native-toast-message'

import { postApi, postError } from '@/features/content/api/postApi'
import useConfirmation from '@/shared/hooks/useConfirmation'
import type { PostAction } from '@/features/content/model/types'
import type { PostResponse } from '@/features/content/dto/PostResponse'
import type { PostRevisionResponse } from '@/features/content/dto/PostRevisionResponse'
import { postId } from '@/features/content/lib/post'

const mutationCopy = {
  restore: {
    title: 'Khôi phục bài viết',
    message: 'Đưa bài viết về trạng thái trước khi xóa.'
  },
  delete: {
    title: 'Xóa bài',
    message: 'Bài được ẩn công khai, lịch sử vẫn được giữ lại.'
  }
}

export default function usePostDetail(
  id: string,
  preferPending = false,
  onUpdated?: () => void
) {
  const router = useRouter()
  const [post, setPost] = useState<PostResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [history, setHistory] = useState<PostRevisionResponse[] | null>(null)
  const [selectedRevision, setSelectedRevision] =
    useState<PostRevisionResponse | null>(null)
  const [showPending, setShowPending] = useState(preferPending)
  const [comparisonBase, setComparisonBase] =
    useState<PostRevisionResponse | null>(null)
  const [selecting, setSelecting] = useState(false)
  const comparisonRequest = useRef(0)
  const version = useRef(0)
  const requests = useRef(new Map<string, string>())
  const { requestConfirmation, confirmationProps } = useConfirmation()

  const load = useCallback(async () => {
    const request = ++version.current
    setLoading(true)
    setError(null)

    try {
      const value = await postApi.get(id)
      if (request === version.current) {
        setPost(value)
        setHistory(null)
        setSelectedRevision(null)
        setComparisonBase(null)
        comparisonRequest.current++
        setSelecting(false)
      }
    } catch (failure) {
      if (request === version.current) {
        setError(postError(failure))
      }
    } finally {
      if (request === version.current) {
        setLoading(false)
      }
    }
  }, [id])

  useFocusEffect(
    useCallback(() => {
      void load()

      return () => {
        version.current++
        comparisonRequest.current++
      }
    }, [load])
  )

  const requestId = (signature: string) => {
    const existing = requests.current.get(signature)
    if (existing) {
      return existing
    }

    const value = postId()
    requests.current.set(signature, value)
    return value
  }

  const failed = async (failure: unknown) => {
    if (isAxiosError(failure) && failure.response?.status === 409) {
      await load()
    }

    throw new Error(postError(failure))
  }

  const mutate = (action: PostAction) => {
    if (!post) {
      return
    }

    const { title, message } = mutationCopy[action]
    requestConfirmation({
      title: `${title}?`,
      message,
      confirmLabel: title,
      destructive: action === 'delete',
      onConfirm: async () => {
        try {
          const result = await postApi.mutate(
            post.id,
            action,
            requestId(`${action}|${post.version}`),
            post.version
          )
          setPost(result)
          onUpdated?.()
          Toast.show({ type: 'success', text1: 'Đã cập nhật bài viết' })
        } catch (failure) {
          await failed(failure)
        }
      }
    })
  }

  const review = (approve: boolean) => {
    if (!post) {
      return
    }

    if (!approve && !reason.trim()) {
      setError('Nhập lý do từ chối.')
      return
    }

    requestConfirmation({
      title: approve ? 'Phê duyệt nội dung?' : 'Từ chối nội dung?',
      message: approve
        ? 'Nội dung này sẽ được công khai sau khi phê duyệt.'
        : 'Tác giả sẽ thấy lý do từ chối và có thể sửa gửi lại.',
      confirmLabel: approve ? 'Phê duyệt' : 'Từ chối',
      destructive: !approve,
      onConfirm: async () => {
        try {
          const signature = [
            'review',
            post.version,
            post.pendingRevision?.id,
            approve,
            reason
          ].join('|')
          setPost(
            await postApi.review(post, requestId(signature), approve, reason)
          )
          setReason('')
          Toast.show({
            type: 'success',
            text1: approve ? 'Đã phê duyệt' : 'Đã từ chối'
          })
          router.dismissTo({
            pathname: '/moderate',
            params: { section: 'posts' }
          })
        } catch (failure) {
          await failed(failure)
        }
      }
    })
  }

  const loadHistory = async () => {
    if (history) {
      setHistory(null)
      return
    }

    try {
      setHistory(await postApi.history(id))
    } catch (failure) {
      setError(postError(failure))
    }
  }

  const selectRevision = async (item: PostRevisionResponse) => {
    const request = ++comparisonRequest.current
    setSelecting(true)
    try {
      const base = item.baseRevisionId
        ? await postApi.revision(id, item.baseRevisionId)
        : null
      if (request !== comparisonRequest.current) {
        return
      }
      setComparisonBase(base)
      setSelectedRevision(item)
    } catch (failure) {
      if (request === comparisonRequest.current) {
        setError(postError(failure))
      }
    } finally {
      if (request === comparisonRequest.current) {
        setSelecting(false)
      }
    }
  }

  const feature = (route: 'home' | 'category') => {
    if (!post) {
      return
    }

    const active =
      route === 'home' ? post.featuredHome : post.featuredInCategory
    requestConfirmation({
      title: active ? 'Gỡ bài nổi bật?' : 'Đánh dấu bài nổi bật?',
      message:
        route === 'home'
          ? 'Áp dụng cho khu vực nổi bật trang chủ.'
          : 'Áp dụng cho chuyên mục của bài viết.',
      confirmLabel: active ? 'Gỡ nổi bật' : 'Đánh dấu',
      onConfirm: async () => {
        try {
          setPost(
            await postApi.feature(
              post,
              requestId(`feature|${route}|${post.version}`),
              route,
              !active
            )
          )
          onUpdated?.()
        } catch (failure) {
          await failed(failure)
        }
      }
    })
  }

  return {
    router,
    post,
    loading,
    error,
    reason,
    setReason,
    history,
    selectedRevision,
    comparisonBase,
    selecting,
    selectRevision,
    setSelectedRevision,
    showPending,
    setShowPending,
    load,
    mutate,
    review,
    feature,
    loadHistory,
    confirmationProps
  }
}
