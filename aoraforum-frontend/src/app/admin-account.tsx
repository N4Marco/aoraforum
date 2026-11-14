import { useLocalSearchParams } from 'expo-router'
import AdminAccountScreen from '@/features/administration/screens/AdminAccountScreen'

export default function AdminAccountRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <AdminAccountScreen key={id} id={id} />
}
