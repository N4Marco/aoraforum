import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'

import { postDraftStorage } from '@/storage/postDraftStorage'
import { useAuthStore } from '@/store/authStore'
import type { LocalPostDraft } from '@/types/post'

export default function useLocalPostDrafts() {
  const userId = useAuthStore((state) => state.user?.id)
  const [drafts, setDrafts] = useState<LocalPostDraft[]>([])
  const [error, setError] = useState<string | null>(null)

  useFocusEffect(
    useCallback(() => {
      let active = true

      const load = async () => {
        setDrafts([])
        setError(null)
        if (!userId) {
          return
        }

        try {
          const items = await postDraftStorage.list(userId)
          if (active) {
            setDrafts(items)
          }
        } catch {
          if (active) {
            setError('Chưa đọc được các bản nháp trên thiết bị.')
          }
        }
      }

      void load()

      return () => {
        active = false
      }
    }, [userId])
  )

  return { drafts, error }
}
