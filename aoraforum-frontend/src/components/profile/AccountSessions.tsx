import { useCallback, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'

import { getAuthErrorMessage } from '@/api/authApi'
import { apiClient } from '@/api/axios'

interface Session {
  id: string
  deviceName: string | null
  lastUsedAt: string
  current: boolean
}

export function useAccountSessions() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [error, setError] = useState<string | null>(null)
  const reload = useCallback(async () => {
    try {
      setSessions(
        (await apiClient.get<{ sessions: Session[] }>('/auth/account/sessions'))
          .data.sessions
      )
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
  return { sessions, error, reload }
}

export default function AccountSessions({
  sessions,
  error,
  reload,
  disabled
}: ReturnType<typeof useAccountSessions> & { disabled: boolean }) {
  const [revoking, setRevoking] = useState(false)
  const revoke = async (id: string) => {
    setRevoking(true)
    try {
      await apiClient.delete(`/auth/account/sessions/${id}`)
      await reload()
    } catch (failure) {
      Alert.alert('Chưa thể kết thúc phiên', getAuthErrorMessage(failure))
    } finally {
      setRevoking(false)
    }
  }
  return (
    <View className='mt-7 rounded-3xl border border-black-200 bg-black-100 p-5'>
      <Text className='font-psemibold text-lg text-white'>
        Thiết bị đăng nhập
      </Text>
      {sessions.map((session) => (
        <View key={session.id} className='mt-4 border-t border-black-200 pt-4'>
          <Text className='font-pmedium text-sm text-white'>
            {session.deviceName || 'Thiết bị Android'}
            {session.current ? ' · Thiết bị này' : ''}
          </Text>
          <Text className='mt-1 text-xs text-gray-100'>
            Hoạt động: {new Date(session.lastUsedAt).toLocaleString('vi-VN')}
          </Text>
          {!session.current ? (
            <Pressable
              accessibilityRole='button'
              disabled={disabled || revoking}
              onPress={() =>
                Alert.alert(
                  'Kết thúc phiên?',
                  'Thiết bị này sẽ cần đăng nhập lại.',
                  [
                    { text: 'Hủy', style: 'cancel' },
                    {
                      text: 'Kết thúc phiên',
                      style: 'destructive',
                      onPress: () => void revoke(session.id)
                    }
                  ]
                )
              }
              className='mt-3 self-start py-2'
            >
              <Text className='text-sm text-red-300'>Kết thúc phiên</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
      {error ? (
        <Text className='mt-4 text-sm text-red-300'>{error}</Text>
      ) : null}
    </View>
  )
}
