import { useCallback, useState } from 'react'
import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import ImagePreviewModal from '@/shared/ui/ImagePreviewModal'
import AvatarActions from '@/features/profile/components/AvatarActions'
import ProfileCard from '@/features/profile/components/ProfileCard'
import ProfileHeader from '@/features/profile/components/ProfileHeader'
import ProfileMenu from '@/features/auth/components/AccountMenu'
import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import PostList from '@/features/content/components/PostList'
import useAvatarUpload from '@/features/profile/hooks/useAvatarUpload'
import useProfile from '@/features/profile/hooks/useProfile'
import { useAuthStore } from '@/features/auth/model/authStore'

export default function ProfileScreen() {
  const router = useRouter()
  const user = useAuthStore((state) => state.user)
  const status = useAuthStore((state) => state.status)
  const { profile, reload, loading, error } = useProfile()
  const { uploading, chooseAvatar } = useAvatarUpload(reload)
  const [menuOpen, setMenuOpen] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [viewingAvatar, setViewingAvatar] = useState(false)
  useFocusEffect(
    useCallback(
      () => () => {
        setMenuOpen(false)
        setAvatarOpen(false)
        setViewingAvatar(false)
      },
      []
    )
  )
  const authenticated = status === 'authenticated' && user !== null
  const roles = profile?.roles ?? user?.roles ?? []
  const role = roles.includes('ADMIN')
    ? 'ADMIN'
    : roles.includes('MODERATOR')
      ? 'MODERATOR'
      : 'MEMBER'
  const name =
    profile?.displayName ?? user?.displayName ?? user?.username ?? 'Chào bạn!'
  const profileContent = (
    <>
      <ProfileHeader
        authenticated={authenticated}
        role={role}
        menuOpen={menuOpen}
        onEdit={() => router.push(authenticated ? '/edit-profile' : '/sign-in')}
        onMenu={() => setMenuOpen(true)}
      />
      <ProfileCard
        profile={profile}
        name={name}
        username={user?.username ?? ''}
        authenticated={authenticated}
        uploading={uploading}
        onAvatarPress={() =>
          authenticated ? setAvatarOpen(true) : router.push('/sign-in')
        }
      />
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
      {!authenticated ? (
        <Pressable
          accessibilityRole='button'
          onPress={() => router.push('/sign-in')}
          className='mt-6 items-center rounded-2xl bg-secondary p-4'
        >
          <Text className='font-psemibold text-primary'>Đăng nhập</Text>
        </Pressable>
      ) : null}
      {authenticated ? <View className='mt-6 h-px bg-black-200' /> : null}
    </>
  )

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className='flex-1 bg-primary'
    >
      {authenticated ? (
        <PostList
          key={user.id}
          mode='mine'
          presentation='feed'
          publishedOnly
          header={profileContent}
          embedded
          onRefreshHeader={reload}
          refreshDisabled={uploading}
        />
      ) : (
        <RefreshScrollView
          onRefresh={reload}
          refreshDisabled={uploading}
          contentContainerStyle={{ paddingHorizontal: 18, paddingVertical: 24 }}
        >
          {profileContent}
        </RefreshScrollView>
      )}

      <ProfileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
      {authenticated && profile ? (
        <AvatarActions
          open={avatarOpen}
          canView={!!profile.avatarUrl}
          onClose={() => setAvatarOpen(false)}
          onView={() => {
            setAvatarOpen(false)
            setViewingAvatar(true)
          }}
          onChoose={() => {
            setAvatarOpen(false)
            void chooseAvatar()
          }}
        />
      ) : null}
      {viewingAvatar && profile?.avatarUrl ? (
        <ImagePreviewModal
          source={{
            uri: profile.avatarUrl
          }}
          accessibilityLabel={`Ảnh đại diện của ${name}`}
          onClose={() => setViewingAvatar(false)}
        />
      ) : null}
    </SafeAreaView>
  )
}
