import { Tabs } from 'expo-router'

import TabIcon from '@/bootstrap/navigation/TabIcon'
import TabsLoadingState from '@/bootstrap/navigation/TabsLoadingState'
import { useAuthStore } from '@/features/auth/model/authStore'

const options = (name, icon) => ({
  title: name,
  headerShown: false,
  tabBarIcon: ({ color, focused, size }) => (
    <TabIcon
      icon={icon}
      color={color}
      name={name}
      focused={focused}
      size={size}
    />
  )
})

export default function TabsLayout() {
  const status = useAuthStore((state) => state.status)
  const user = useAuthStore((state) => state.user)
  const signedIn = status === 'authenticated'
  const canReview =
    signedIn &&
    user?.roles.some((role) => role === 'ADMIN' || role === 'MODERATOR')

  if (status === 'idle' || status === 'initializing')
    return <TabsLoadingState />

  return (
    <Tabs
      screenOptions={{
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#FFA001',
        tabBarInactiveTintColor: '#CDCDE0',
        tabBarStyle: {
          backgroundColor: '#161622',
          borderTopColor: '#232533',
          height: 84,
          paddingTop: 20
        }
      }}
    >
      <Tabs.Screen name='home' options={options('Trang chủ', 'home')} />
      <Tabs.Protected guard={!!canReview}>
        <Tabs.Screen
          name='moderate'
          options={options('Duyệt bài', 'shield-checkmark')}
        />
      </Tabs.Protected>
      <Tabs.Protected guard={signedIn}>
        <Tabs.Screen
          name='create'
          options={options('Bài của tôi', 'add-circle')}
        />
      </Tabs.Protected>
      <Tabs.Screen
        name='account'
        options={options('Tài khoản', 'person-circle')}
      />
    </Tabs>
  )
}
