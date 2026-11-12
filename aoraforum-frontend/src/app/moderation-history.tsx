import ModerationHistoryScreen from '@/components/moderation/ModerationHistoryScreen'
import { useLocalSearchParams } from 'expo-router'

export default function ModerationHistoryRoute() {
  const { postId } = useLocalSearchParams<{ postId?: string }>()
  return <ModerationHistoryScreen key={postId ?? 'all'} postId={postId} />
}
