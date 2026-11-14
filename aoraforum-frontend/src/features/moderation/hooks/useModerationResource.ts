import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { postError } from '@/features/content/api/postApi'

export default function useModerationResource<T>(loader: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const version = useRef(0)
  const load = useCallback(async () => {
    const request = ++version.current
    setLoading(true)
    setError('')
    try {
      const result = await loader()
      if (request === version.current) {
        setData(result)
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
  }, [loader])
  useFocusEffect(
    useCallback(() => {
      void load()
      return () => {
        version.current++
      }
    }, [load])
  )
  return { data, loading, error, load, setData, setError }
}
