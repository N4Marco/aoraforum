import { Redirect, useLocalSearchParams } from 'expo-router'

import ModerationCaseScreen from '@/features/moderation/screens/ModerationCaseScreen'

export default function ModerationCaseRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>()

  if (!id) {
    return <Redirect href='/moderate' />
  }

  return <ModerationCaseScreen key={id} id={id} />
}
