import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { administrationApi } from '@/api/administrationApi'
import { taxonomyApi } from '@/api/taxonomyApi'
import { postError } from '@/api/postApi'
import type { AdminAccount } from '@/types/administration'
import type { Category } from '@/types/taxonomy'

export default function useAdminAccount(id: string) {
  const [account, setAccount] = useState<AdminAccount | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const version = useRef(0)

  const load = useCallback(async () => {
    const request = ++version.current
    setLoading(true)
    setError('')
    try {
      const [detail, choices] = await Promise.all([
        administrationApi.account(id),
        taxonomyApi.adminCategories()
      ])
      if (request === version.current) {
        setAccount(detail)
        setCategories(choices)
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
      }
    }, [load])
  )

  return { account, setAccount, categories, loading, error, load }
}
