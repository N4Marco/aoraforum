import type { ReactNode } from 'react'
import { useState } from 'react'
import { Image, Pressable, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useAuthStore } from '@/features/auth/model/authStore'
import useSearchHistory from '@/features/content/hooks/useSearchHistory'
import MaintenanceNotice from '@/features/home/components/MaintenanceNotice'

const logo = require('@/assets/images/logo-small.png')

export default function HomeHeader({
  onSearch,
  filters
}: {
  onSearch: (query: string) => void
  filters?: ReactNode
}) {
  const user = useAuthStore((state) => state.user)
  const [query, setQuery] = useState('')
  const history = useSearchHistory()
  const [historyOpen, setHistoryOpen] = useState(false)
  const search = (value = query) => {
    const term = value.trim()
    setQuery(term)
    history.remember(term)
    setHistoryOpen(false)
    onSearch(term)
  }
  return (
    <View className='mb-3 gap-3'>
      <View className='flex-row items-start justify-between'>
        <View className='flex-1'>
          <Text className='font-pmedium text-sm text-gray-100'>
            Chào mừng trở lại
          </Text>
          <Text
            numberOfLines={1}
            className='font-psemibold text-2xl text-white'
          >
            {user?.username ?? 'Khách'}
          </Text>
        </View>
        <Image
          source={logo}
          className='mt-1 h-10 w-9'
          resizeMode='contain'
          accessibilityLabel='Aora Forum'
        />
      </View>
      <MaintenanceNotice />
      <View className='min-h-11 flex-row items-center rounded-2xl border border-black-200 bg-black-100 pl-4'>
        <TextInput
          accessibilityLabel='Tìm bài viết, nội dung hoặc tác giả'
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => search()}
          onFocus={() => setHistoryOpen(true)}
          returnKeyType='search'
          maxLength={200}
          placeholder='Tìm bài viết theo tiêu đề'
          placeholderTextColor='#74748A'
          className='min-h-11 flex-1 text-sm text-white'
        />
        {query ? (
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Xóa tìm kiếm'
            onPress={() => {
              setQuery('')
              onSearch('')
            }}
            className='h-11 w-8 items-center justify-center'
          >
            <Ionicons name='close' size={20} color='#CDCDE0' />
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Tìm kiếm'
          onPress={() => search()}
          className='h-11 w-11 items-center justify-center'
        >
          <Ionicons name='search' size={23} color='#CDCDE0' />
        </Pressable>
        {filters}
      </View>
      {historyOpen && history.items.length ? (
        <View className='rounded-xl border border-black-200 bg-black-100 p-3'>
          <View className='mb-2 flex-row items-center justify-between'>
            <Text className='text-xs text-gray-100'>Tìm kiếm gần đây</Text>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Đóng lịch sử tìm kiếm'
              onPress={() => setHistoryOpen(false)}
              className='h-8 w-8 items-center justify-center'
            >
              <Ionicons name='close' size={18} color='#CDCDE0' />
            </Pressable>
          </View>
          {history.items.slice(0, 5).map((item) => (
            <View key={item} className='flex-row items-center gap-2'>
              <Pressable
                accessibilityRole='button'
                onPress={() => search(item)}
                className='min-h-10 flex-1 flex-row items-center gap-2'
              >
                <Ionicons name='time-outline' size={16} color='#74748A' />
                <Text numberOfLines={1} className='flex-1 text-sm text-white'>
                  {item}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole='button'
                accessibilityLabel={`Xóa từ khóa ${item}`}
                onPress={() => history.remove(item)}
                className='h-10 w-10 items-center justify-center'
              >
                <Ionicons name='close' size={16} color='#74748A' />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}
