import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'

import { moderationApi } from '@/features/moderation/api/moderationApi'
import { postError } from '@/features/content/api/postApi'
import type { AppealResponse } from '@/features/moderation/dto/AppealResponse'
import type { ReportResponse } from '@/features/moderation/dto/ReportResponse'
import type { ModerationActionResponse } from '@/features/moderation/dto/ModerationActionResponse'

export type ModerationHistoryTab = 'actions' | 'appeals' | 'reports'
export type ModerationHistoryItem =
  ModerationActionResponse | AppealResponse | ReportResponse

const loaders = {
  actions: moderationApi.sanctions,
  appeals: moderationApi.myAppeals,
  reports: moderationApi.myReports
}

export default function useModerationHistory(
  tab: ModerationHistoryTab,
  postId?: string
) {
  const [items, setItems] = useState<ModerationHistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const version = useRef(0)
  const fetching = useRef(false)
  const nextPage = useRef<number | null>(null)
  const failedPage = useRef(0)

  const load = useCallback(
    async (page = 0) => {
      if (page > 0 && fetching.current) {
        return
      }
      const request = ++version.current
      fetching.current = true
      setLoading(true)
      setError('')
      failedPage.current = page
      try {
        const values = await loaders[tab](page, postId)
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
        nextPage.current = values.length === 10 ? page + 1 : null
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
    [tab, postId]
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
    refreshing,
    error,
    refresh,
    more,
    retry: () => load(failedPage.current)
  }
}
