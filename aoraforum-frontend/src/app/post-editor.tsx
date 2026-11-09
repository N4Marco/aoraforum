import { useLocalSearchParams } from 'expo-router'

import PostEditor from '@/components/content/PostEditor'

export default function PostEditorScreen() {
  const { id, recovery } = useLocalSearchParams<{
    id?: string
    recovery?: string
  }>()

  return <PostEditor key={id ?? 'new'} id={id} recovery={recovery} />
}
