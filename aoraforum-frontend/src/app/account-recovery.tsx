import { useState } from 'react'
import { Alert, Pressable, Text, TextInput, View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Ionicons } from '@expo/vector-icons'

import { getAuthErrorMessage } from '@/api/authApi'
import { authTokenVault } from '@/api/authTokenVault'
import { apiClient, rawApiClient } from '@/api/axios'
import RefreshScrollView from '@/components/RefreshScrollView'
import { useAuthStore } from '@/store/authStore'
import type { AuthSessionResponse, OtpChallengeResponse } from '@/types/auth'

export default function AccountRecoveryScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>()
  const router = useRouter()
  const status = useAuthStore((state) => state.status)
  const deletion = mode === 'delete' && status === 'authenticated'
  const [email, setEmail] = useState('')
  const [token, setToken] = useState<string | null>(null)
  const [otp, setOtp] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const send = async () => {
    if (!deletion && !email.trim()) {
      setError('Vui lòng nhập email tài khoản.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const response = deletion
        ? await apiClient.post<OtpChallengeResponse>(
            '/auth/account/delete/start'
          )
        : await rawApiClient.post<OtpChallengeResponse>(
            '/auth/account/restore/start',
            { email: email.trim() }
          )
      setToken(response.data.transactionToken)
      setOtp('')
      Alert.alert('Kiểm tra email', response.data.message)
    } catch (failure) {
      setError(getAuthErrorMessage(failure))
    } finally {
      setBusy(false)
    }
  }
  const complete = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setError('Vui lòng nhập mã xác minh gồm 6 chữ số.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      if (deletion) {
        await apiClient.post('/auth/account/delete/complete', {
          transactionToken: token,
          otp
        })
        await useAuthStore.getState().clearLocalSession()
        Alert.alert(
          'Đã ghi nhận yêu cầu',
          'Bạn có 30 ngày để khôi phục trước khi tài khoản được xóa.'
        )
        router.replace('/sign-in')
      } else {
        const installationId = await authTokenVault.getInstallationId()
        const { data } = await rawApiClient.post<AuthSessionResponse>(
          '/auth/account/restore/complete',
          { transactionToken: token, otp, installationId }
        )
        if (await useAuthStore.getState().acceptSession(data)) {
          Alert.alert('Đã khôi phục tài khoản')
          router.replace('/profile')
        }
      }
    } catch (failure) {
      setError(getAuthErrorMessage(failure))
    } finally {
      setBusy(false)
    }
  }
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <RefreshScrollView
        refreshDisabled={busy}
        keyboardShouldPersistTaps='handled'
        contentContainerStyle={{ padding: 24 }}
      >
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Quay lại'
          disabled={busy}
          onPress={() => router.back()}
          className='mb-6 self-start p-3'
        >
          <Ionicons name='arrow-back' size={24} color='white' />
        </Pressable>
        <Text className='font-pbold text-2xl text-white'>
          {deletion ? 'Yêu cầu xóa tài khoản' : 'Khôi phục tài khoản'}
        </Text>
        <Text className='mb-6 mt-4 text-sm leading-6 text-gray-100'>
          {deletion
            ? 'Bạn sẽ được đăng xuất trên mọi thiết bị. Sau 30 ngày, thông tin cá nhân sẽ được vô danh hóa và ảnh đại diện bị xóa. Bài viết công khai được giữ dưới tên tài khoản đã xóa. Trong thời gian ân hạn, bạn có thể khôi phục bằng email.'
            : 'Nhập email của tài khoản đang trong thời gian chờ xóa. Chúng tôi sẽ gửi mã xác minh để khôi phục trong vòng 30 ngày.'}
        </Text>
        {!deletion ? (
          <TextInput
            accessibilityLabel='Email tài khoản'
            value={email}
            onChangeText={(value) => {
              setEmail(value)
              setToken(null)
            }}
            editable={!busy}
            autoCapitalize='none'
            keyboardType='email-address'
            placeholder='Email tài khoản'
            placeholderTextColor='#74748A'
            className='mb-5 rounded-2xl border border-black-200 bg-black-100 p-4 text-white'
          />
        ) : null}
        {token ? (
          <View>
            <TextInput
              accessibilityLabel='Mã xác minh'
              value={otp}
              onChangeText={setOtp}
              editable={!busy}
              keyboardType='number-pad'
              autoComplete='sms-otp'
              maxLength={6}
              placeholder='Mã xác minh 6 chữ số'
              placeholderTextColor='#74748A'
              className='mb-5 rounded-2xl border border-black-200 bg-black-100 p-4 text-white'
            />
            <Pressable
              accessibilityRole='button'
              disabled={busy}
              onPress={() => void complete()}
              className='items-center rounded-2xl bg-secondary p-4'
            >
              <Text className='font-psemibold text-primary'>
                {busy
                  ? 'Đang xử lý...'
                  : deletion
                    ? 'Xác nhận yêu cầu xóa'
                    : 'Khôi phục tài khoản'}
              </Text>
            </Pressable>
          </View>
        ) : null}
        <Pressable
          accessibilityRole='button'
          disabled={busy}
          onPress={() => void send()}
          className='mt-5 items-center rounded-2xl border border-secondary p-4'
        >
          <Text className='font-pmedium text-secondary'>
            {busy
              ? 'Đang xử lý...'
              : token
                ? 'Gửi lại mã xác minh'
                : 'Gửi mã xác minh'}
          </Text>
        </Pressable>
        {error ? (
          <Text
            accessibilityRole='alert'
            className='mt-5 text-sm leading-6 text-red-300'
          >
            {error}
          </Text>
        ) : null}
      </RefreshScrollView>
    </SafeAreaView>
  )
}
