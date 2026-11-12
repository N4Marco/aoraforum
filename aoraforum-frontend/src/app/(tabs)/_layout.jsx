import { Text, View } from 'react-native'
import { Tabs } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Ionicons } from '@expo/vector-icons'

import { useNotificationStore } from '@/store/notificationStore'
import { useAuthStore } from '../../store/authStore'

const EMPTY_ROLES = []
const MEMBER_ROLES = ['USER', 'MODERATOR', 'ADMIN']

const TabIcon = ({ icon, color, name, focused, size }) => {
  return (
    <View className='items-center justify-center gap-2'>
      <Ionicons name={icon} size={size} color={color} />
      <Text
        numberOfLines={1}
        className={`${focused ? 'font-semibold' : 'font-pregular'} text-xs`}
        style={{ width: '100%', color }}
      >
        {name}
      </Text>
    </View>
  )
}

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
    return (
      <SafeAreaView className='h-full bg-primary'>
        <View className='flex-1 px-4 pt-6'>
          <View className='mb-8 flex-row items-start justify-between'>
            <View className='mr-4 flex-1'>
              <View className='h-4 w-24 rounded-lg bg-black-200' />
              <View className='mt-3 h-8 w-40 rounded-xl bg-black-200' />
            </View>

            <View className='mt-1 h-10 w-10 rounded-xl bg-black-200' />
          </View>

          <View className='mb-6 h-14 rounded-2xl bg-black-200' />
          <View className='mb-4 h-24 rounded-2xl bg-black-200' />
          <View className='mb-4 h-24 rounded-2xl bg-black-200' />
          <View className='h-24 rounded-2xl bg-black-200' />
        </View>

        <View className='border-t border-black-200 bg-black-100 px-6 pb-6 pt-5'>
          <View className='flex-row justify-between'>
            {[0, 1, 2, 3, 4].map((item) => (
              <View key={item} className='items-center'>
                <View className='mb-2 h-6 w-6 rounded-full bg-black-200' />
                <View className='h-3 w-12 rounded-full bg-black-200' />
              </View>
            ))}
          </View>
        </View>
      </SafeAreaView>
    )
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
