import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { moderationApi } from '@/features/moderation/api/moderationApi'
import { postApi, postError } from '@/features/content/api/postApi'
import type { PostSummaryResponse } from '@/features/content/dto/PostSummaryResponse'
import type { AppealResponse } from '@/features/moderation/dto/AppealResponse'
import type { ModerationCaseResponse } from '@/features/moderation/dto/ModerationCaseResponse'

export type ModerationQueueKind = 'posts' | 'cases' | 'appeals' | 'history'
export type ModerationQueueItem =
  PostSummaryResponse | ModerationCaseResponse | AppealResponse

export default function useModerationQueue(
  kind: ModerationQueueKind,
  targetId?: string
) {
  const [items, setItems] = useState<ModerationQueueItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const version = useRef(0)
  const fetching = useRef(false)
  const nextPage = useRef<number | null>(null)

  const load = useCallback(
    async (page = 0) => {
      if (page > 0 && fetching.current) {
        return
      }
      const request = ++version.current
      fetching.current = true
      setLoading(true)
      setError('')
      try {
        let values: ModerationQueueItem[]
        let more: number | null
        if (kind === 'posts') {
          const result = await postApi.list(
            'review',
            page === 0 ? null : String(page)
          )
          values = result.items
          more = result.nextCursor === null ? null : Number(result.nextCursor)
        } else if (kind === 'history') {
          if (!targetId) {
            throw new Error('Không xác định được bài viết.')
          }
          values = await moderationApi.targetHistory(targetId, page)
          more = values.length === 10 ? page + 1 : null
        } else {
          values =
            kind === 'cases'
              ? await moderationApi.cases(page)
              : await moderationApi.appeals(page)
          more = values.length === 10 ? page + 1 : null
        }
        if (request !== version.current) {
          return
        }
        setItems((current) =>
          page === 0
            ? values
            : Array.from(
                new Map(
                  [...current, ...values].map((item) => [item.id, item])
                ).values()
              )
        )
        nextPage.current = more
      } catch (failure) {
        if (request === version.current) {
          setError(postError(failure))
        }
      } finally {
        if (request === version.current) {
          fetching.current = false
          setLoading(false)
        }
      }
    },
    [kind, targetId]
  )
  useFocusEffect(
    useCallback(() => {
      void load()
      return () => {
        version.current++
        fetching.current = false
      }
    }, [load])
  )
  const refresh = async () => {
    setRefreshing(true)
    try {
      await load()
    } finally {
      setRefreshing(false)
    }
  }
  const more = () => {
    if (nextPage.current !== null && !fetching.current && !error) {
      void load(nextPage.current)
    }
  }
  return {
    items,
    loading,
    error,
    refreshing,
    refresh,
    more,
    reload: () => load()
  }
}
