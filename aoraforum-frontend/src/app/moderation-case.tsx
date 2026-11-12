import { Redirect, useLocalSearchParams } from 'expo-router'

import ModerationCaseScreen from '@/components/moderation/ModerationCaseScreen'

export default function ModerationCaseRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>()

  if (!id) {
    return <Redirect href='/moderate' />
  }

  return <ModerationCaseScreen key={id} id={id} />
}
