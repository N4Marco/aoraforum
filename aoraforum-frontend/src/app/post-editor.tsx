import { useLocalSearchParams } from 'expo-router'

import PostEditorScreen from '@/features/content/screens/PostEditorScreen'

export default function PostEditorRoute() {
  const { id } = useLocalSearchParams<{
    id?: string
  }>()

  return <PostEditorScreen key={id ?? 'new'} id={id} />
}
