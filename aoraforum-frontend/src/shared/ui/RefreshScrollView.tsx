import { useContext, useState } from 'react'
import {
  Alert,
  RefreshControl,
  ScrollView,
  type ScrollViewProps
} from 'react-native'

import { getApiErrorMessage } from '@/shared/api/errorMessage'
import { RefreshContext } from './RefreshContext'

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
  const defaultRefresh = useContext(RefreshContext)
  const [refreshing, setRefreshing] = useState(false)
  const refresh = async () => {
    if (refreshing || refreshDisabled) return
    setRefreshing(true)
    try {
      if (onRefresh) await onRefresh()
      else await defaultRefresh?.()
    } catch (error) {
      Alert.alert('Chưa thể làm mới', getApiErrorMessage(error))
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
