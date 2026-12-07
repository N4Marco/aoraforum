import { useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import ProfileHeader from '@/features/profile/components/ProfileHeader'
import ProfileCard from '@/features/profile/components/ProfileCard'
import ImagePreviewModal from '@/shared/ui/ImagePreviewModal'
import PostList from '@/features/content/components/PostList'
import PostButton from '@/shared/ui/ActionButton'
import usePublicProfile from '@/features/profile/hooks/usePublicProfile'

export default function PublicProfileScreen({ id }: { id: string }) {
  const router = useRouter()
  const { profile, loading, error, reload } = usePublicProfile(id)
  const [viewingAvatar, setViewingAvatar] = useState(false)
  const roles = profile?.roles ?? []
  const role = roles.includes('ADMIN')
    ? 'ADMIN'
    : roles.includes('MODERATOR')
      ? 'MODERATOR'
      : 'MEMBER'
  const header = (
    <ProfileHeader authenticated role={role} onBack={() => router.back()} />
  )
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className='flex-1 bg-primary'
    >
      {!profile ? <View className='px-5 pt-5'>{header}</View> : null}
      {error ? (
        <View className='gap-4 px-5 py-4'>
          <Text accessibilityRole='alert' className='text-red-300'>
            {error}
          </Text>
          <PostButton title='Thử lại' onPress={() => void reload()} />
        </View>
      ) : null}
      {loading && !profile ? <ActivityIndicator color='#FF9C01' /> : null}
      {profile ? (
        <PostList
          mode='public'
          authorId={id}
          embedded
          publishedOnly
          onRefreshHeader={reload}
          empty={
            <Text className='py-10 text-center text-gray-100'>
              Chưa có bài viết công khai.
            </Text>
          }
          header={
            <>
              {header}
              <ProfileCard
                profile={profile}
                name={profile.displayName}
                username={profile.username}
                authenticated
                uploading={false}
                onAvatarPress={
                  profile.avatarUrl ? () => setViewingAvatar(true) : undefined
                }
              />
              <View className='mt-4 rounded-2xl border border-black-200 bg-black-100 px-5 py-4'>
                <Text
                  className={`text-sm leading-6 ${profile.bio ? 'text-white' : 'text-center text-gray-100'}`}
                >
                  {profile.bio || 'Chưa có tiểu sử.'}
                </Text>
              </View>
              <View className='mt-6 h-px bg-black-200' />
            </>
          }
        />
      ) : null}
      {viewingAvatar && profile?.avatarUrl ? (
        <ImagePreviewModal
          source={{ uri: profile.avatarUrl }}
          accessibilityLabel={`Ảnh đại diện của ${profile.displayName}`}
          onClose={() => setViewingAvatar(false)}
        />
      ) : null}
    </SafeAreaView>
  )
}
