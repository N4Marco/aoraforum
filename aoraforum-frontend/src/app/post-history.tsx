import { useLocalSearchParams } from 'expo-router'

import PostHistoryScreen from '@/components/content/PostHistoryScreen'

export default function PostHistory() {
  const { id } = useLocalSearchParams<{ id: string }>()

  return <PostHistoryScreen key={id} id={id} />
}
