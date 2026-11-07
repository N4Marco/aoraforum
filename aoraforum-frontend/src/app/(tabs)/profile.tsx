import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Ionicons } from '@expo/vector-icons'

import PreviewImage from '@/components/PreviewImage'
import ProfileMenu from '@/components/profile/ProfileMenu'
import RefreshScrollView from '@/components/RefreshScrollView'
import useProfile from '@/hooks/useProfile'
import { useAuthStore } from '@/store/authStore'

const genderLabels = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
  UNDISCLOSED: 'Không tiết lộ'
}

export default function ProfileScreen() {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const status = useAuthStore((state) => state.status)
  const { profile, reload, loading, error } = useProfile()
  const [menuOpen, setMenuOpen] = useState(false)
  useFocusEffect(useCallback(() => () => setMenuOpen(false), []))
  const authenticated = status === 'authenticated' && user !== null
  const roles = profile?.roles ?? user?.roles ?? []
  const role = roles.includes('ADMIN')
    ? 'ADMIN'
    : roles.includes('MODERATOR')
      ? 'MODERATOR'
      : 'MEMBER'
  const name = profile?.displayName ?? user?.username ?? 'Chào bạn!'

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className='flex-1 bg-primary'
    >
      <RefreshScrollView
        onRefresh={reload}
        contentContainerStyle={{ paddingHorizontal: 18, paddingVertical: 24 }}
      >
        <View className='mb-5 flex-row items-center gap-3'>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel={authenticated ? 'Chỉnh sửa hồ sơ' : 'Đăng nhập'}
            onPress={() =>
              router.push(authenticated ? '/edit-profile' : '/sign-in')
            }
            className='h-12 w-12 items-center justify-center'
          >
            <Ionicons name='pencil-outline' size={25} color='#CDCDE0' />
          </Pressable>
          <View className='h-12 flex-1 items-center justify-center rounded-2xl border border-black-200 bg-black-100'>
            <View className='rounded-full border border-secondary px-3 py-1'>
              <Text className='font-psemibold text-xs text-secondary'>
                {authenticated ? role : 'GUEST'}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityRole='button'
            accessibilityLabel='Mở menu hồ sơ'
            accessibilityState={{ expanded: menuOpen }}
            onPress={() => setMenuOpen(true)}
            className='h-12 w-12 items-center justify-center'
          >
            <Ionicons name='menu' size={28} color='#FF9C01' />
          </Pressable>
        </View>
        <View className='flex-row items-center gap-4 rounded-3xl border border-black-200 bg-black-100 p-4'>
          {profile?.avatarUrl ? (
            <PreviewImage
              source={{ uri: profile.avatarUrl }}
              accessibilityLabel={`Ảnh đại diện của ${name}`}
              style={{
                width: 88,
                height: 88,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: '#FF9C01'
              }}
            />
          ) : (
            <View className='h-24 w-24 items-center justify-center rounded-2xl border border-secondary bg-secondary/10'>
              <Text className='font-pbold text-3xl text-secondary'>
                {name.slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
          <View className='flex-1 gap-2'>
            <Text className='font-psemibold text-lg text-white'>{name}</Text>
            {authenticated ? (
              <>
                <Text className='text-xs text-gray-100'>
                  @{profile?.username ?? user.username}
                </Text>
                <Text className='text-xs text-gray-100'>
                  Ngày sinh:{' '}
                  {profile?.dateOfBirth
                    ? profile.dateOfBirth.split('-').reverse().join('/')
                    : 'Chưa cập nhật'}
                </Text>
                <Text className='text-xs text-gray-100'>
                  Giới tính:{' '}
                  {profile?.gender
                    ? genderLabels[profile.gender]
                    : 'Không tiết lộ'}
                </Text>
              </>
            ) : (
              <Text className='text-sm leading-6 text-gray-100'>
                Đăng nhập để xem và quản lý hồ sơ của bạn.
              </Text>
            )}
          </View>
        </View>
        <View className='mt-4 rounded-2xl border border-black-200 bg-black-100 px-5 py-4'>
          <Text
            className={`text-sm leading-6 ${profile?.bio ? 'text-white' : 'text-center text-gray-100'}`}
          >
            {profile?.bio ||
              (authenticated
                ? 'Chưa có tiểu sử. Nhấn biểu tượng bút để thêm.'
                : 'Không gian của bạn trong cộng đồng Aora Forum.')}
          </Text>
        </View>
        {error ? (
          <View className='mt-5'>
            <Text accessibilityRole='alert' className='text-sm text-red-300'>
              {error}
            </Text>
            <Pressable
              accessibilityRole='button'
              disabled={loading}
              onPress={() => void reload()}
              className='self-start py-3'
            >
              <Text className='text-secondary'>Thử lại</Text>
            </Pressable>
          </View>
        ) : null}
        {loading && !profile ? (
          <ActivityIndicator color='#FF9C01' className='mt-6' />
        ) : null}
        {authenticated && profile ? (
          <View className='mt-6 rounded-3xl border border-black-200 bg-black-100 p-5'>
            <Text className='font-psemibold text-sm text-white'>
              Thông tin riêng tư
            </Text>
            <Text selectable className='mt-3 text-sm text-gray-100'>
              {profile.email}
            </Text>
            <Text className='mt-3 text-xs leading-6 text-gray-100'>
              Google:{' '}
              {profile.providers.includes('GOOGLE')
                ? 'Đã liên kết'
                : 'Chưa liên kết'}{' '}
              · Passkey: {profile.passkeyCount}
            </Text>
            <Pressable
              accessibilityRole='button'
              onPress={() => router.push('/security')}
              className='mt-4 flex-row items-center justify-between'
            >
              <Text className='font-pmedium text-sm text-secondary'>
                Quản lý bảo mật
              </Text>
              <Ionicons name='chevron-forward' size={18} color='#FF9C01' />
            </Pressable>
          </View>
        ) : !authenticated ? (
          <Pressable
            accessibilityRole='button'
            onPress={() => router.push('/sign-in')}
            className='mt-6 items-center rounded-2xl bg-secondary p-4'
          >
            <Text className='font-psemibold text-primary'>Đăng nhập</Text>
          </Pressable>
        ) : null}
      </RefreshScrollView>
      <ProfileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </SafeAreaView>
  )
}
