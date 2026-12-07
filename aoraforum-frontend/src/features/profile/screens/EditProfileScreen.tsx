import { useCallback } from 'react'
import { useFocusEffect } from 'expo-router'
import {
  BackHandler,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  View
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'

import ProfileForm from '@/features/profile/components/ProfileForm'
import RefreshScrollView from '@/shared/ui/RefreshScrollView'
import useEditProfile from '@/features/profile/hooks/useEditProfile'
import ConfirmationModal from '@/shared/ui/ConfirmationModal'
import ActionButton from '@/shared/ui/ActionButton'

export default function EditProfileScreen() {
  const {
    profile,
    loading,
    reload,
    error,
    saving,
    message,
    form,
    dirty,
    change,
    save,
    back,
    confirmationProps
  } = useEditProfile()
  useFocusEffect(
    useCallback(() => {
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        back()
        return true
      })
      return () => listener.remove()
    }, [back])
  )
  return (
    <SafeAreaView className='flex-1 bg-primary'>
      <View className='flex-row items-center justify-between px-4 py-3'>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel='Quay lại'
          disabled={saving}
          onPress={back}
          className='h-12 w-12 items-center justify-center'
        >
          <Ionicons name='arrow-back' size={25} color='white' />
        </Pressable>
        <Text className='font-psemibold text-lg text-white'>
          Chỉnh sửa hồ sơ
        </Text>
        <Pressable
          accessibilityRole='button'
          disabled={saving || !form}
          onPress={() => void save()}
          className='p-3'
        >
          <Text className='font-psemibold text-secondary'>Lưu</Text>
        </Pressable>
      </View>
      <KeyboardAvoidingView
        className='flex-1'
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <RefreshScrollView
          onRefresh={reload}
          refreshDisabled={saving || dirty}
          keyboardShouldPersistTaps='handled'
          keyboardDismissMode='on-drag'
          contentContainerStyle={{
            padding: 24
          }}
        >
          {loading && !profile ? <ActivityIndicator color='#FF9C01' /> : null}
          {profile && form ? (
            <ProfileForm
              profile={profile}
              form={form}
              saving={saving}
              onChange={change}
            />
          ) : null}
          {message || error ? (
            <Text
              accessibilityRole='alert'
              className='mt-5 text-sm leading-6 text-red-300'
            >
              {message ?? error}
            </Text>
          ) : null}
          {error && !profile ? (
            <View className='mt-4'>
              <ActionButton
                title='Thử lại'
                disabled={loading}
                onPress={() => void reload()}
              />
            </View>
          ) : null}
          {saving ? (
            <ActivityIndicator color='#FF9C01' className='mt-5' />
          ) : null}
        </RefreshScrollView>
      </KeyboardAvoidingView>
      <ConfirmationModal {...confirmationProps} />
    </SafeAreaView>
  )
}
