import { useLocalSearchParams } from 'expo-router'

import AppealComposeScreen from '@/features/moderation/screens/AppealComposeScreen'

export default function AppealComposeRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()

  return <AppealComposeScreen key={id} id={id} />
}
