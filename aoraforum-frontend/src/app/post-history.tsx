import { useLocalSearchParams } from 'expo-router'

import PostHistoryScreen from '@/features/content/screens/PostHistoryScreen'

export default function PostHistory() {
  const { id } = useLocalSearchParams<{ id: string }>()

  return <PostHistoryScreen key={id} id={id} />
}
