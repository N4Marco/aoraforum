import { ActivityIndicator, Text, View } from 'react-native'

import Avatar from '@/shared/ui/Avatar'
import { genders } from '@/features/profile/constants/profile'
import { Ionicons } from '@expo/vector-icons'
import RelativeTime from '@/shared/ui/RelativeTime'
import type { ProfileResponse } from '@/features/profile/dto/ProfileResponse'

export default function ProfileCard({
  profile,
  name,
  username,
  authenticated,
  uploading,
  onAvatarPress
}: {
  profile:
    | (Pick<ProfileResponse, 'avatarUrl' | 'username' | 'registeredAt'> &
        Partial<Pick<ProfileResponse, 'dateOfBirth' | 'gender'>>)
    | null
  name: string
  username: string
  authenticated: boolean
  uploading: boolean
  onAvatarPress: () => void
}) {
  const gender =
    genders.find((item) => item.value === profile?.gender) ?? genders[0]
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
              Tham gia: <RelativeTime date={profile?.registeredAt} />
            </Text>
            {profile && 'dateOfBirth' in profile ? (
              <>
                <Text className='text-xs text-gray-100'>
                  Ngày sinh:{' '}
                  {profile?.dateOfBirth
                    ? profile.dateOfBirth.split('-').reverse().join('/')
                    : 'Chưa cập nhật'}
                </Text>
                <View className='flex-row items-center gap-1.5'>
                  <Text className='text-xs text-gray-100'>Giới tính:</Text>
                  <Ionicons name={gender.icon} size={15} color={gender.color} />
                  <Text className='text-xs text-gray-100'>{gender.label}</Text>
                </View>
              </>
            ) : null}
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
