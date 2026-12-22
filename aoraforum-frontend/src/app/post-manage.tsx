import { useLocalSearchParams } from 'expo-router'
import PostDetailScreen from '@/features/content/screens/PostDetailScreen'

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <PostDetailScreen id={id} mode='owner' />
}
