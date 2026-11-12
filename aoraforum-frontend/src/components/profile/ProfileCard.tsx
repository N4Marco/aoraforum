import { ActivityIndicator, Text, View } from 'react-native'

import Avatar from '@/components/Avatar'
import { genderLabels } from '@/constants/profile'
import type { Profile } from '@/types/profile'

export default function ProfileCard({
  profile,
  name,
  username,
  authenticated,
  uploading,
  onAvatarPress
}: {
  profile: Profile | null
  name: string
  username: string
  authenticated: boolean
  uploading: boolean
  onAvatarPress: () => void
}) {
  return (
    <View className='flex-row items-center gap-4 rounded-3xl border border-black-200 bg-black-100 p-4'>
      <View>
        <Avatar
          src={profile?.avatarUrl}
          name={name}
          disabled={uploading || (authenticated && !profile)}
          onPress={onAvatarPress}
        />
        {uploading ? (
          <View
            pointerEvents='none'
            className='absolute inset-0 items-center justify-center rounded-full bg-black/60'
          >
            <ActivityIndicator color='#FF9C01' />
          </View>
        ) : null}
      </View>
      <View className='flex-1 gap-2'>
        <Text className='font-psemibold text-lg text-white'>{name}</Text>
        {authenticated ? (
          <>
            <Text className='text-xs text-gray-100'>
              @{profile?.username ?? username}
            </Text>
            <Text className='text-xs text-gray-100'>
              Ngày tham gia:{' '}
              {profile?.registeredAt
                ? new Date(profile.registeredAt).toLocaleDateString('vi-VN')
                : '—'}
            </Text>
            <Text className='text-xs text-gray-100'>
              Ngày sinh:{' '}
              {profile?.dateOfBirth
                ? profile.dateOfBirth.split('-').reverse().join('/')
                : 'Chưa cập nhật'}
            </Text>
            <Text className='text-xs text-gray-100'>
              Giới tính:{' '}
              {profile?.gender ? genderLabels[profile.gender] : 'Không tiết lộ'}
            </Text>
          </>
        ) : (
          <Text className='text-sm leading-6 text-gray-100'>
            Đăng nhập để xem và quản lý hồ sơ của bạn.
          </Text>
        )}
      </View>
    </View>
  )
}
