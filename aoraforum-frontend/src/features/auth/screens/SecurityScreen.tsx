import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import AuthMethodOptions from '@/features/auth/components/AuthMethodOptions'
import AccountSessions from '@/features/auth/components/AccountSessions'
import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import useAccountSecurity from '@/features/auth/hooks/useAccountSecurity'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import useConfirmation from '@/shared/hooks/useConfirmation'
import { useAuthStore } from '@/features/auth/model/authStore'

export default function SecurityScreen() {
  const user = useAuthStore((state) => state.user)
  const { requestConfirmation, confirmationProps } = useConfirmation()
  const {
    router,
    accountSessions,
    profile,
    reloadProfile,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    error,
    isSubmitting,
    changePassword,
    addPasskey,
    linkOAuth,
    logoutEverywhere
  } = useAccountSecurity()
  const canDeleteAccount = !(profile?.roles ?? user?.roles ?? []).some(
    (role) => role === 'ADMIN' || role === 'MODERATOR'
  )
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View className='flex-1'>
        <RefreshScrollView
          refreshDisabled={isSubmitting}
          onRefresh={async () => {
            await Promise.all([accountSessions.reload(), reloadProfile()])
          }}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingVertical: 40
          }}
          keyboardShouldPersistTaps='handled'
        >
          <View className='flex-row items-center gap-3'>
            <Pressable
              accessibilityRole='button'
              accessibilityLabel='Quay lại'
              disabled={isSubmitting}
              onPress={() => router.back()}
              className='h-12 w-12 items-center justify-center'
            >
              <Ionicons name='arrow-back' size={25} color='white' />
            </Pressable>
            <Text className='flex-1 font-psemibold text-lg text-white'>
              Bảo mật tài khoản
            </Text>
          </View>
          <Text className='mt-3 font-pregular text-sm leading-6 text-gray-100'>
            Đổi hoặc tạo mật khẩu, thêm passkey và quản lý các phiên đăng nhập.
          </Text>

          <View className='mt-7 gap-4 rounded-3xl border border-black-200 bg-black-100 p-5'>
            <Text className='font-psemibold text-lg text-white'>Mật khẩu</Text>
            <Text className='font-pregular text-xs leading-5 text-gray-100'>
              Nếu tài khoản chưa có mật khẩu, bạn có thể để trống mật khẩu hiện
              tại.
            </Text>
            <TextInput
              value={currentPassword}
              onChangeText={setCurrentPassword}
              editable={!isSubmitting}
              autoCapitalize='none'
              autoComplete='current-password'
              maxLength={72}
              placeholder='Mật khẩu hiện tại (nếu có)'
              placeholderTextColor='#74748A'
              secureTextEntry
              className='h-14 rounded-2xl border border-black-200 bg-primary px-4 font-pregular text-white'
            />
            <TextInput
              value={newPassword}
              onChangeText={setNewPassword}
              editable={!isSubmitting}
              autoCapitalize='none'
              autoComplete='new-password'
              maxLength={72}
              placeholder='Mật khẩu mới'
              placeholderTextColor='#74748A'
              secureTextEntry
              className='h-14 rounded-2xl border border-black-200 bg-primary px-4 font-pregular text-white'
            />
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={!isSubmitting}
              autoCapitalize='none'
              autoComplete='new-password'
              maxLength={72}
              placeholder='Nhập lại mật khẩu mới'
              placeholderTextColor='#74748A'
              secureTextEntry
              className='h-14 rounded-2xl border border-black-200 bg-primary px-4 font-pregular text-white'
            />
            <Pressable
              accessibilityRole='button'
              disabled={isSubmitting}
              onPress={() => void changePassword()}
              className='h-14 items-center justify-center rounded-2xl bg-secondary'
            >
              <Text className='font-pbold text-sm text-primary'>
                Cập nhật mật khẩu
              </Text>
            </Pressable>
          </View>

          <AuthMethodOptions
            mode='manage'
            disabled={isSubmitting}
            onOAuth={(provider) => void linkOAuth(provider)}
            onPasskey={() => void addPasskey()}
          />

          {profile ? (
            <Text className='mt-4 text-sm leading-6 text-gray-100'>
              Google:{' '}
              {profile.providers.includes('GOOGLE')
                ? 'Đã liên kết'
                : 'Chưa liên kết'}{' '}
              · Passkey: {profile.passkeyCount}
            </Text>
          ) : null}
          <AccountSessions {...accountSessions} disabled={isSubmitting} />

          {error ? (
            <Text className='mt-5 font-pregular text-sm leading-5 text-red-300'>
              {error}
            </Text>
          ) : null}

          {isSubmitting ? (
            <ActivityIndicator className='mt-5' color='#FF9C01' />
          ) : null}

          <Pressable
            accessibilityRole='button'
            disabled={isSubmitting}
            onPress={() =>
              requestConfirmation({
                title: 'Đăng xuất?',
                message: 'Tất cả phiên đăng nhập hiện tại sẽ kết thúc.',
                confirmLabel: 'Đăng xuất',
                destructive: true,
                onConfirm: logoutEverywhere
              })
            }
            className='mt-7 h-14 items-center justify-center rounded-2xl border border-red-500/60'
          >
            <Text className='font-psemibold text-sm text-red-300'>
              Đăng xuất
            </Text>
          </Pressable>
          {canDeleteAccount ? (
            <Pressable
              accessibilityRole='button'
              disabled={isSubmitting}
              onPress={() =>
                router.push({
                  pathname: '/account-recovery',
                  params: {
                    mode: 'delete'
                  }
                })
              }
              className='mt-5 items-center p-4'
            >
              <Text className='font-pmedium text-sm text-red-300 underline'>
                Yêu cầu xóa tài khoản
              </Text>
            </Pressable>
          ) : null}
        </RefreshScrollView>
      </View>
      <ConfirmationModal {...confirmationProps} />
    </SafeAreaView>
  )
}
