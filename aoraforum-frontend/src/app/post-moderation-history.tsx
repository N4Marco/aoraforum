import { useLocalSearchParams } from 'expo-router'

import PostModerationHistoryScreen from '@/features/moderation/screens/PostModerationHistoryScreen'

export default function PostModerationHistoryRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()

  return <PostModerationHistoryScreen key={id} id={id} />
}
