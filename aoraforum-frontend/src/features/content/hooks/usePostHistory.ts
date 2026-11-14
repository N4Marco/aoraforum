import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'

import { postApi, postError } from '@/features/content/api/postApi'
import type { PostResponse } from '@/features/content/dto/PostResponse'
import type { PostRevisionResponse } from '@/features/content/dto/PostRevisionResponse'

export default function usePostHistory(id: string) {
  const [data, setData] = useState<{
    post: PostResponse
    revisions: PostRevisionResponse[]
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState<string[]>([])
  const version = useRef(0)

  const load = useCallback(async () => {
    const request = ++version.current
    setLoading(true)
    setError('')
    try {
      const [post, revisions] = await Promise.all([
        postApi.get(id),
        postApi.history(id, true)
      ])
      if (request !== version.current) {
        return
      }

      const previous = revisions.filter(
        (revision) => revision.id !== post.publishedRevision?.id
      )
      setData({ post, revisions: previous })
      setExpanded(previous.length ? [previous[0].id] : [])
    } catch (failure) {
      if (request === version.current) {
        setData(null)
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
      }
    }, [load])
  )

  const toggle = (revisionId: string) => {
    setExpanded((current) =>
      current.includes(revisionId)
        ? current.filter((value) => value !== revisionId)
        : [...current, revisionId]
    )
  }

  return { data, loading, error, expanded, load, toggle }
}
