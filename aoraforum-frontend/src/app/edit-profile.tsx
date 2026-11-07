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
import * as ImagePicker from 'expo-image-picker'
import { SafeAreaView } from 'react-native-safe-area-context'

import { Ionicons } from '@expo/vector-icons'

import { getAuthErrorMessage } from '@/api/authApi'
import { profileApi, type ProfileUpdate } from '@/api/profileApi'
import PreviewImage from '@/components/PreviewImage'
import RefreshScrollView from '@/components/RefreshScrollView'
import useProfile, { syncProfileUser } from '@/hooks/useProfile'

const genders = [
  { value: 'UNDISCLOSED', label: 'Không tiết lộ' },
  { value: 'MALE', label: 'Nam' },
  { value: 'FEMALE', label: 'Nữ' },
  { value: 'OTHER', label: 'Khác' }
] as const

export default function EditProfileScreen() {
  const router = useRouter()
  const { profile, loading, reload, error } = useProfile()
  const [draft, setForm] = useState<ProfileUpdate | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const form =
    draft ??
    (profile
      ? {
          username: profile.username,
          displayName: profile.displayName,
          bio: profile.bio ?? '',
          dateOfBirth: profile.dateOfBirth,
          gender: profile.gender ?? 'UNDISCLOSED'
        }
      : null)
  const dirty = draft !== null
  const [openedAt] = useState(() => Date.now())
  const change = (patch: Partial<ProfileUpdate>) => {
    setMessage(null)
    setForm(form ? { ...form, ...patch } : null)
  }
  const save = async () => {
    if (!form) return
    if (!form.displayName.trim() || form.username.trim().length < 3) {
      setMessage('Vui lòng nhập tên hiển thị và tên người dùng từ 3 ký tự.')
      return
    }
    if (form.dateOfBirth) {
      const date = new Date(`${form.dateOfBirth}T00:00:00Z`)
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth) ||
        Number.isNaN(date.valueOf()) ||
        date.toISOString().slice(0, 10) !== form.dateOfBirth ||
        date > new Date()
      ) {
        setMessage(
          'Ngày sinh cần có dạng YYYY-MM-DD và không được ở tương lai.'
        )
        return
      }
    }
    setSaving(true)
    try {
      syncProfileUser(await profileApi.update(form))
      setForm(null)
      Alert.alert('Đã lưu hồ sơ', 'Thông tin của bạn đã được cập nhật.')
      router.back()
    } catch (failure) {
      setMessage(getAuthErrorMessage(failure))
    } finally {
      setSaving(false)
    }
  }
  const avatar = async (remove = false) => {
    setMessage(null)
    try {
      if (remove) {
        setSaving(true)
        await profileApi.removeAvatar()
      } else {
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.9
        })
        if (result.canceled) return
        const image = result.assets[0]
        if (image.fileSize && image.fileSize > 5 * 1024 * 1024) {
          setMessage('Ảnh đại diện không được vượt quá 5 MB.')
          return
        }
        const mime = image.mimeType ?? 'image/jpeg'
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime)) {
          setMessage('Vui lòng chọn ảnh JPEG, PNG hoặc WebP.')
          return
        }
        setSaving(true)
        await profileApi.uploadAvatar(image.uri, mime)
      }
      await reload()
    } catch (failure) {
      setMessage(getAuthErrorMessage(failure))
    } finally {
      setSaving(false)
    }
  }
  const back = () => {
    if (!dirty) {
      router.back()
      return
    }
    Alert.alert('Bỏ thay đổi?', 'Các thông tin chưa lưu sẽ bị bỏ.', [
      { text: 'Tiếp tục sửa', style: 'cancel' },
      {
        text: 'Bỏ thay đổi',
        style: 'destructive',
        onPress: () => router.back()
      }
    ])
  }
  const usernameLocked =
    !!profile?.usernameChangedAt &&
    new Date(profile.usernameChangedAt).valueOf() + 30 * 86400000 > openedAt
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
      <RefreshScrollView
        onRefresh={reload}
        refreshDisabled={saving}
        keyboardShouldPersistTaps='handled'
        contentContainerStyle={{ padding: 24 }}
      >
        {loading && !profile ? <ActivityIndicator color='#FF9C01' /> : null}
        {profile && form ? (
          <>
            <View className='mb-7 items-center'>
              {profile.avatarUrl ? (
                <PreviewImage
                  source={{ uri: profile.avatarUrl }}
                  accessibilityLabel='Ảnh đại diện'
                  style={{ width: 112, height: 112, borderRadius: 24 }}
                />
              ) : (
                <View className='h-28 w-28 items-center justify-center rounded-3xl bg-black-100'>
                  <Ionicons name='person-outline' size={48} color='#CDCDE0' />
                </View>
              )}
              <Pressable
                accessibilityRole='button'
                disabled={saving}
                onPress={() => void avatar()}
                className='p-3'
              >
                <Text className='font-pmedium text-secondary'>
                  Thay ảnh đại diện
                </Text>
              </Pressable>
              {profile.avatarUrl ? (
                <Pressable
                  accessibilityRole='button'
                  disabled={saving}
                  onPress={() =>
                    Alert.alert(
                      'Xóa ảnh đại diện?',
                      'Bạn có thể thêm ảnh mới sau.',
                      [
                        { text: 'Hủy', style: 'cancel' },
                        {
                          text: 'Xóa ảnh',
                          style: 'destructive',
                          onPress: () => void avatar(true)
                        }
                      ]
                    )
                  }
                >
                  <Text className='text-sm text-red-300'>Xóa ảnh</Text>
                </Pressable>
              ) : null}
            </View>
            {[
              {
                key: 'displayName' as const,
                label: 'Tên hiển thị',
                max: 100,
                locked: false
              },
              {
                key: 'username' as const,
                label: 'Tên người dùng',
                max: 50,
                locked: usernameLocked
              },
              { key: 'bio' as const, label: 'Tiểu sử', max: 500, locked: false }
            ].map((field) => (
              <View key={field.key} className='mb-5'>
                <Text className='mb-2 font-pmedium text-sm text-white'>
                  {field.label}
                </Text>
                <TextInput
                  value={form[field.key] ?? ''}
                  onChangeText={(value) => change({ [field.key]: value })}
                  editable={!saving && !field.locked}
                  multiline={field.key === 'bio'}
                  maxLength={field.max}
                  autoCapitalize={
                    field.key === 'username' ? 'none' : 'sentences'
                  }
                  className={`rounded-2xl border border-black-200 bg-black-100 p-4 text-white ${field.locked ? 'opacity-50' : ''}`}
                />
                {field.key === 'username' ? (
                  <Text className='mt-2 text-xs leading-5 text-gray-100'>
                    Tên người dùng chỉ đổi một lần trong 30 ngày.
                  </Text>
                ) : null}
              </View>
            ))}
            <Text className='mb-2 font-pmedium text-sm text-white'>
              Ngày sinh
            </Text>
            <TextInput
              value={form.dateOfBirth ?? ''}
              onChangeText={(value) => change({ dateOfBirth: value || null })}
              editable={!saving}
              placeholder='YYYY-MM-DD'
              placeholderTextColor='#74748A'
              maxLength={10}
              keyboardType='numbers-and-punctuation'
              className='rounded-2xl border border-black-200 bg-black-100 p-4 text-white'
            />
            <Text className='mb-5 mt-2 text-xs leading-5 text-gray-100'>
              Bạn có thể cập nhật ngày sinh. Ngày sinh không được ở tương lai.
            </Text>
            <Text className='mb-3 font-pmedium text-sm text-white'>
              Giới tính
            </Text>
            <View className='mb-6 flex-row flex-wrap gap-2'>
              {genders.map((gender) => (
                <Pressable
                  key={gender.value}
                  accessibilityRole='radio'
                  accessibilityState={{ checked: form.gender === gender.value }}
                  disabled={saving}
                  onPress={() => change({ gender: gender.value })}
                  className={`rounded-full border px-4 py-3 ${form.gender === gender.value ? 'border-secondary bg-secondary/10' : 'border-black-200 bg-black-100'}`}
                >
                  <Text
                    className={
                      form.gender === gender.value
                        ? 'text-secondary'
                        : 'text-gray-100'
                    }
                  >
                    {gender.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text className='text-xs leading-5 text-gray-100'>
              Email: {profile.email}. Email không thay đổi qua form hồ sơ.
            </Text>
          </>
        ) : null}
        {message || error ? (
          <Text
            accessibilityRole='alert'
            className='mt-5 text-sm leading-6 text-red-300'
          >
            {message ?? error}
          </Text>
        ) : null}
        {saving ? <ActivityIndicator color='#FF9C01' className='mt-5' /> : null}
      </RefreshScrollView>
    </SafeAreaView>
  )
}
