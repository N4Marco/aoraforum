import { useLocalSearchParams } from 'expo-router'
import PostDetailScreen from '@/features/content/screens/PostDetailScreen'

export default function PostModerationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <PostDetailScreen id={id} mode='moderation' />
}
