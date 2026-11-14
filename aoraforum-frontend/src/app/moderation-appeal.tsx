import { useLocalSearchParams } from 'expo-router'

import ModerationAppealScreen from '@/features/moderation/screens/ModerationAppealScreen'

export default function ModerationAppealRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()

  return <ModerationAppealScreen key={id} id={id} />
}
