import RefreshScrollView from '@/components/RefreshScrollView'
import { useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Pressable,
  Text,
  TextInput,
  View
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { authApi, getAuthErrorMessage } from '@/api/authApi'
import { linkOAuthToCurrentAccount } from '@/api/oauthFlow'
import { addPasskeyToCurrentAccount } from '@/api/passkeyFlow'
import AuthMethodOptions from '@/components/AuthMethodOptions'
import AccountSessions, {
  useAccountSessions
} from '@/components/profile/AccountSessions'
import useProfile from '@/hooks/useProfile'
import { useAuthStore } from '@/store/authStore'
import type { OAuthProvider } from '@/types/auth'

export default function SecurityScreen() {
  const router = useRouter()
  const accountSessions = useAccountSessions()
  const { profile, reload: reloadProfile } = useProfile()
  const clearLocalSession = useAuthStore((state) => state.clearLocalSession)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const changePassword = async () => {
    if (
      newPassword.length < 8 ||
      !/\p{L}/u.test(newPassword) ||
      !/\d/.test(newPassword)
    ) {
      setError('Mật khẩu mới cần có ít nhất 8 ký tự, gồm chữ và số.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu nhập lại chưa khớp.')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      await authApi.changePassword({
        currentPassword: currentPassword || undefined,
        newPassword
      })
      await clearLocalSession()
      Alert.alert(
        'Đã cập nhật mật khẩu',
        'Các phiên đăng nhập đã được kết thúc. Vui lòng đăng nhập lại.'
      )
      router.replace('/sign-in')
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const addPasskey = async () => {
    setIsSubmitting(true)
    setError(null)
    try {
      await addPasskeyToCurrentAccount()
      await reloadProfile()
      Alert.alert(
        'Đã thêm passkey',
        'Bạn có thể dùng passkey ở lần đăng nhập sau.'
      )
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const linkOAuth = async (provider: OAuthProvider) => {
    setIsSubmitting(true)
    setError(null)
    try {
      await linkOAuthToCurrentAccount(provider)
      await reloadProfile()
      Alert.alert(
        'Đã liên kết tài khoản',
        'Bạn có thể đăng nhập bằng Google ở lần sau.'
      )
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const logoutEverywhere = async () => {
    setIsSubmitting(true)
    setError(null)
    try {
      await authApi.logoutAll()
      await clearLocalSession()
      router.replace('/sign-in')
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View className='flex-1'>
        <RefreshScrollView
          refreshDisabled={isSubmitting}
          onRefresh={async () => {
            await Promise.all([accountSessions.reload(), reloadProfile()])
          }}
          contentContainerStyle={{ paddingHorizontal: 24, paddingVertical: 40 }}
          keyboardShouldPersistTaps='handled'
        >
          <Pressable
            accessibilityRole='button'
            disabled={isSubmitting}
            onPress={() => router.back()}
            className='mb-6 self-start py-2'
          >
            <Text className='font-pmedium text-sm text-secondary'>
              Quay lại
            </Text>
          </Pressable>

          <Text className='font-pbold text-3xl text-white'>
            Bảo mật tài khoản
          </Text>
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
              Alert.alert(
                'Đăng xuất trên mọi thiết bị',
                'Tất cả phiên đăng nhập hiện tại sẽ kết thúc.',
                [
                  { text: 'Hủy', style: 'cancel' },
                  {
                    text: 'Đăng xuất tất cả',
                    style: 'destructive',
                    onPress: () => void logoutEverywhere()
                  }
                ]
              )
            }
            className='mt-7 h-14 items-center justify-center rounded-2xl border border-red-500/60'
          >
            <Text className='font-psemibold text-sm text-red-300'>
              Đăng xuất trên mọi thiết bị
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole='button'
            disabled={isSubmitting}
            onPress={() =>
              router.push({
                pathname: '/account-recovery',
                params: { mode: 'delete' }
              })
            }
            className='mt-5 items-center p-4'
          >
            <Text className='font-pmedium text-sm text-red-300'>
              Yêu cầu xóa tài khoản
            </Text>
          </Pressable>
        </RefreshScrollView>
      </View>
    </SafeAreaView>
  )
}
