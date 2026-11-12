import { useLocalSearchParams } from 'expo-router'
import PostDetailScreen from '@/components/content/PostDetailScreen'

export default function PostModerationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <PostDetailScreen id={id} mode='moderation' />
}
