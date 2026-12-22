import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'

import { accountApi } from '@/features/auth/api/accountApi'
import { getApiErrorMessage } from '@/shared/api/errorMessage'
import type { AccountSessionsResponseSession } from '@/features/auth/dto/AccountSessionsResponse'
import useConfirmation from '@/shared/hooks/useConfirmation'

export default function useAccountSessions() {
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const [sessions, setSessions] = useState<AccountSessionsResponseSession[]>([])
  const [error, setError] = useState<string | null>(null)
  const [revoking, setRevoking] = useState(false)
  const reload = useCallback(async () => {
    try {
      setSessions(await accountApi.sessions())
      setError(null)
    } catch (failure) {
      setError(getApiErrorMessage(failure))
    }
  }, [])
  useFocusEffect(
    useCallback(() => {
      void reload()
    }, [reload])
  )
  const revoke = async (id: string) => {
    setRevoking(true)
    try {
      await accountApi.revokeSession(id)
      await reload()
    } catch (failure) {
      throw new Error(getApiErrorMessage(failure))
    } finally {
      setRevoking(false)
    }
  }
  const confirmRevoke = (id: string) => {
    requestConfirmation({
      title: 'Kết thúc phiên?',
      message: 'Thiết bị này sẽ cần đăng nhập lại.',
      confirmLabel: 'Kết thúc phiên',
      destructive: true,
      onConfirm: () => revoke(id)
    })
  }
  return {
    sessions,
    error,
    reload,
    revoking,
    confirmRevoke,
    confirmationProps
  }
}
