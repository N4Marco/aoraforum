import { useLocalSearchParams } from 'expo-router'
import PublicProfileScreen from '@/features/profile/screens/PublicProfileScreen'

export default function UserProfileRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <PublicProfileScreen key={id} id={id} />
}
