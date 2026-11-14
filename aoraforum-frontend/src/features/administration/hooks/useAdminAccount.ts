import { useCallback, useRef, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { administrationApi } from '@/features/administration/api/administrationApi'
import { taxonomyApi } from '@/features/taxonomy/api/taxonomyApi'
import { postError } from '@/features/content/api/postApi'
import type { AccountResponse } from '@/features/administration/dto/AccountResponse'
import type { CategoryResponse } from '@/features/taxonomy/dto/CategoryResponse'

export default function useAdminAccount(id: string) {
  const [account, setAccount] = useState<AccountResponse | null>(null)
  const [categories, setCategories] = useState<CategoryResponse[]>([])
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
