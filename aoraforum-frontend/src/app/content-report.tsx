import { useLocalSearchParams } from 'expo-router'

import ContentReportScreen from '@/features/moderation/screens/ContentReportScreen'

export default function ContentReportRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()

  return <ContentReportScreen key={id} id={id} />
}
