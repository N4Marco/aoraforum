import { useLocalSearchParams } from 'expo-router'
import AdminAccountScreen from '@/components/administration/AdminAccountScreen'

export default function AdminAccountRoute() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <AdminAccountScreen key={id} id={id} />
}
