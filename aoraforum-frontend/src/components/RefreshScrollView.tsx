import { useState } from 'react'
import {
  Alert,
  RefreshControl,
  ScrollView,
  type ScrollViewProps
} from 'react-native'

import { getAuthErrorMessage } from '@/api/authApi'
import { profileApi } from '@/api/profileApi'
import { syncProfileUser } from '@/hooks/profile/useProfile'
import { useAuthStore } from '@/store/authStore'

interface Props extends ScrollViewProps {
  onRefresh?: () => Promise<void>
  refreshDisabled?: boolean
}

export default function RefreshScrollView({
  onRefresh,
  refreshDisabled,
  contentContainerStyle,
  ...props
}: Props) {
  const [refreshing, setRefreshing] = useState(false)
  const refresh = async () => {
    if (refreshing || refreshDisabled) return
    setRefreshing(true)
    try {
      if (onRefresh) await onRefresh()
      else if (useAuthStore.getState().status === 'authenticated')
        syncProfileUser(await profileApi.me())
    } catch (error) {
      Alert.alert('Chưa thể làm mới', getAuthErrorMessage(error))
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <ScrollView
      {...props}
      contentContainerStyle={[
        {
          flexGrow: 1
        },
        contentContainerStyle
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          enabled={!refreshDisabled}
          onRefresh={() => void refresh()}
          colors={['#FF9C01']}
          progressBackgroundColor='#1E1E2D'
          tintColor='#FF9C01'
        />
      }
    />
  )
}
