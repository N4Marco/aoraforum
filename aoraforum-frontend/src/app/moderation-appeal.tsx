import { useLocalSearchParams } from 'expo-router'

import ModerationAppealScreen from '@/components/moderation/ModerationAppealScreen'

export default function ModerationAppealRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()

  return <ModerationAppealScreen key={id} id={id} />
}
