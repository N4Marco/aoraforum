import { useCallback, useEffect, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { administrationApi } from '@/features/administration/api/administrationApi'
import { postError } from '@/features/content/api/postApi'
import type { AssignableRole } from '@/features/administration/model/types'
import type { UserStatus } from '@/features/auth/enums/UserStatus'
import type { AccountResponse } from '@/features/administration/dto/AccountResponse'

export default function useAdminAccounts() {
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<AssignableRole | ''>('')
  const [status, setStatus] = useState<UserStatus | ''>('')
  const [items, setItems] = useState<AccountResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const version = useRef(0)
  const fetching = useRef(false)
  const nextPage = useRef<number | null>(null)
  const failedPage = useRef(0)

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim()), 300)
    return () => clearTimeout(timer)
  }, [query])

  const load = useCallback(
    async (page = 0) => {
      if (page > 0 && fetching.current) {
        return
      }
      const request = ++version.current
      fetching.current = true
      failedPage.current = page
      setLoading(true)
      setError('')
      try {
        const result = await administrationApi.accounts(
          page,
          search,
          role,
          status
        )
        if (version.current !== request) {
          return
        }
        setItems((current) =>
          page === 0
            ? result.items
            : Array.from(
                new Map(
                  [...current, ...result.items].map((item) => [item.id, item])
                ).values()
              )
        )
        nextPage.current = result.hasMore ? page + 1 : null
      } catch (failure) {
        if (version.current === request) {
          setError(postError(failure))
        }
      } finally {
        if (version.current === request) {
          fetching.current = false
          setLoading(false)
        }
      }
    },
    [search, role, status]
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

  return {
    query,
    setQuery,
    role,
    setRole,
    status,
    setStatus,
    items,
    loading,
    refreshing,
    error,
    refresh,
    retry: () => load(failedPage.current),
    more: () => {
      if (nextPage.current !== null && !fetching.current && !error) {
        void load(nextPage.current)
      }
    }
  }
}
