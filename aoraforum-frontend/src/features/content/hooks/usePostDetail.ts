import { useCallback, useRef, useState } from 'react'
import { useFocusEffect, useRouter } from 'expo-router'
import { isAxiosError } from 'axios'
import Toast from 'react-native-toast-message'

import { postApi, postError } from '@/features/content/api/postApi'
import type { PostResponse } from '@/features/content/dto/PostResponse'
import useConfirmation from '@/shared/hooks/useConfirmation'

export default function usePostDetail(id: string) {
  const router = useRouter()
  const [post, setPost] = useState<PostResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const version = useRef(0)
  const { requestConfirmation, confirmationProps } = useConfirmation()

  const load = useCallback(async () => {
    const request = ++version.current
    setLoading(true)
    setError(null)
    try {
      const value = await postApi.get(id)
      if (request === version.current) setPost(value)
    } catch (failure) {
      if (request === version.current) setError(postError(failure))
    } finally {
      if (request === version.current) setLoading(false)
    }
  }, [id])

  useFocusEffect(
    useCallback(() => {
      void load()
      return () => {
        version.current++
      }
    }, [load])
  )

  const apply = async (
    action: () => Promise<PostResponse>,
    message: string
  ) => {
    const request = version.current
    try {
      const value = await action()
      if (request === version.current) {
        setPost(value)
        setReason('')
        Toast.show({ type: 'success', text1: message })
      }
    } catch (failure) {
      if (
        request === version.current &&
        isAxiosError(failure) &&
        failure.response?.status === 409
      ) {
        await load()
      }
      throw new Error(postError(failure))
    }
  }

  const claim = (release = false) => {
    if (!post?.pendingRevision || !post.reviewClaim) return
    const title = release
      ? 'Nhả lại hàng chờ'
      : post.reviewClaim.status === 'CLAIMED'
        ? 'Nhận lại duyệt'
        : 'Nhận duyệt'
    requestConfirmation({
      title: `${title}?`,
      message: release
        ? 'Người khác có thể nhận duyệt bài này.'
        : 'Bạn sẽ là người xử lý phiên bản đang chờ.',
      confirmLabel: title,
      onConfirm: () =>
        apply(
          () => postApi.claim(post, release),
          release ? 'Đã nhả claim' : 'Đã nhận duyệt'
        )
    })
  }

  const review = (approve: boolean) => {
    if (!post?.pendingRevision) return
    if (!approve && !reason.trim()) {
      setError('Nhập lý do từ chối.')
      return
    }
    setError(null)
    requestConfirmation({
      title: approve ? 'Phê duyệt nội dung?' : 'Từ chối nội dung?',
      message: approve
        ? 'Bản này sẽ được công khai.'
        : 'Tác giả sẽ xem được lý do.',
      confirmLabel: approve ? 'Phê duyệt' : 'Từ chối',
      destructive: !approve,
      onConfirm: () =>
        apply(
          () => postApi.review(post, approve, reason),
          approve ? 'Đã phê duyệt' : 'Đã từ chối'
        )
    })
  }

  return {
    router,
    post,
    loading,
    error,
    reason,
    setReason,
    load,
    claim,
    review,
    confirmationProps
  }
}
