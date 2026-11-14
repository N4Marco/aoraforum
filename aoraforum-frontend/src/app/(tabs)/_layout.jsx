import { Tabs } from 'expo-router'

import TabIcon from '@/bootstrap/navigation/TabIcon'
import TabsLoadingState from '@/bootstrap/navigation/TabsLoadingState'
import { useNotificationStore } from '@/features/notification/model/notificationStore'
import { useAuthStore } from '@/features/auth/model/authStore'

const EMPTY_ROLES = []
const MEMBER_ROLES = ['USER', 'MODERATOR', 'ADMIN']

const TabsLayout = () => {
  const unread = useNotificationStore((state) => state.unread)
  const status = useAuthStore((state) => state.status)
  const roles = useAuthStore((state) => state.user?.roles ?? EMPTY_ROLES)
  const isAuthLoading = status === 'idle' || status === 'initializing'
  const isLoggedIn = status === 'authenticated'
  const canUseMemberTabs =
    isLoggedIn && roles.some((role) => MEMBER_ROLES.includes(role))
  const canModerate =
    isLoggedIn && (roles.includes('MODERATOR') || roles.includes('ADMIN'))

  if (isAuthLoading) {
    return <TabsLoadingState />
  }

  return (
    <Tabs
      screenOptions={{
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#FFA001',
        tabBarInactiveTintColor: '#CDCDE0',
        tabBarStyle: {
          backgroundColor: '#161622',
          borderTopWidth: 1,
          borderTopColor: '#232533',
          height: 84,
          paddingTop: 20
        }
      }}
    >
      <Tabs.Screen
        name='home'
        options={{
          title: 'Home',
          headerShown: false,
          tabBarIcon: ({ color, focused, size }) => (
            <TabIcon
              icon='home'
              color={color}
              name='Home'
              focused={focused}
              size={size}
            />
          )
        }}
      />

      <Tabs.Protected guard={canModerate}>
        <Tabs.Screen
          name='moderate'
          options={{
            title: 'Moderate',
            headerShown: false,
            tabBarIcon: ({ color, focused, size }) => (
              <TabIcon
                icon='shield-checkmark'
                color={color}
                name='Moderate'
                focused={focused}
                size={size}
              />
            )
          }}
        />
      </Tabs.Protected>

      <Tabs.Protected guard={canUseMemberTabs}>
        <Tabs.Screen
          name='create'
          options={{
            title: 'Create',
            headerShown: false,
            tabBarIcon: ({ color, focused, size }) => (
              <TabIcon
                icon='add-circle'
                color={color}
                name='Create'
                focused={focused}
                size={size}
              />
            )
          }}
        />

        <Tabs.Screen
          name='notification'
          options={{
            title: 'Notification',
            tabBarBadge: unread ? (unread > 99 ? '99+' : unread) : undefined,
            tabBarBadgeStyle: { backgroundColor: '#FF9C01', color: '#13131a' },
            headerShown: false,
            tabBarIcon: ({ color, focused, size }) => (
              <TabIcon
                icon='notifications'
                color={color}
                name='Notification'
                focused={focused}
                size={size}
              />
            )
          }}
        />
      </Tabs.Protected>

      <Tabs.Screen
        name='profile'
        options={{
          title: 'Profile',
          headerShown: false,
          tabBarIcon: ({ color, focused, size }) => (
            <TabIcon
              icon='person-circle'
              color={color}
              name='Profile'
              focused={focused}
              size={size}
            />
          )
        }}
      />
    </Tabs>
  )
}

export default TabsLayout
