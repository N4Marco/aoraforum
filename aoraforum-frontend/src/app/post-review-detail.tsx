import { useLocalSearchParams } from 'expo-router'
import PostReviewScreen from '@/components/content/PostReviewScreen'

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <PostReviewScreen id={id} />
}
