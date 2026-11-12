import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'

import { accountApi } from '@/api/accountApi'
import { getAuthErrorMessage } from '@/api/authApi'
import type { AccountSessionsResponseSession } from '@/modules/auth/dto/AccountSessionsResponse'
import useConfirmation from '@/hooks/useConfirmation'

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
      setError(getAuthErrorMessage(failure))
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
      throw new Error(getAuthErrorMessage(failure))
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
