import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'

import { postApi, postError } from '@/api/postApi'
import type { PostListMode, PostSummary, PostSort } from '@/types/post'

export default function usePostList(
  mode: PostListMode,
  categoryId?: string | null,
  search = '',
  tagIds?: string[],
  sort: PostSort = 'latest',
  from?: string | null,
  publishedOnly = false
) {
  const [items, setItems] = useState<PostSummary[]>([])
  const [featured, setFeatured] = useState<PostSummary[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const version = useRef(0)
  const fetching = useRef(false)

  const load = useCallback(
    async (nextCursor: string | null = null) => {
      if (fetching.current && nextCursor !== null) {
        return
      }

      const request = ++version.current
      fetching.current = true
      setLoading(true)
      setError(null)

      try {
        const [page, pins] = await Promise.all([
          postApi.list(
            mode,
            nextCursor,
            categoryId,
            search,
            tagIds,
            sort,
            from,
            publishedOnly
          ),
          mode === 'public' &&
          !search &&
          !tagIds?.length &&
          !from &&
          sort === 'latest' &&
          nextCursor === null
            ? postApi.featured(categoryId ?? undefined)
            : Promise.resolve(null)
        ])
        if (request !== version.current) {
          return
        }

        setItems((current) => {
          if (nextCursor === null) {
            return page.items
          }

          const combined = [...current, ...page.items]
          const unique = new Map(combined.map((post) => [post.id, post]))
          return Array.from(unique.values())
        })
        setCursor(page.nextCursor)
        if (nextCursor === null) {
          setFeatured(pins ?? [])
        }

        setLoaded(true)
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
    [mode, categoryId, search, tagIds, sort, from, publishedOnly]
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

  return {
    items,
    featured,
    loading,
    loaded,
    error,
    reload: () => load(),
    more: () => {
      if (cursor && !loading) {
        void load(cursor)
      }
    }
  }
}
