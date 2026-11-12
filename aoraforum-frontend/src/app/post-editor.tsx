import { useLocalSearchParams } from 'expo-router'

import PostEditor from '@/components/content/PostEditor'

export default function PostEditorScreen() {
  const { id } = useLocalSearchParams<{
    id?: string
  }>()

  return <PostEditor key={id ?? 'new'} id={id} />
}
