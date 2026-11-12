import AnnouncementEditorScreen from '@/components/notification/AnnouncementEditorScreen'
import { useLocalSearchParams } from 'expo-router'

export default function AdminAnnouncementRoute() {
  const { id, sourceId } = useLocalSearchParams<{
    id?: string
    sourceId?: string
  }>()
  return <AnnouncementEditorScreen key={id ?? sourceId ?? 'new'} />
}
