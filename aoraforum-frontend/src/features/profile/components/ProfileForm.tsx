import { Pressable, Text, TextInput, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

import { genders } from '@/features/profile/model/genders'
import type { ProfileResponse } from '@/features/profile/dto/ProfileResponse'
import type { UpdateProfileRequest } from '@/features/profile/dto/UpdateProfileRequest'

interface ProfileFormProps {
  profile: ProfileResponse
  form: UpdateProfileRequest
  saving: boolean
  onChange: (patch: Partial<UpdateProfileRequest>) => void
}

export default function ProfileForm({
  profile,
  form,
  saving,
  onChange
}: ProfileFormProps) {
  return (
    <>
      <View className='mb-5'>
        <Text className='mb-2 font-pmedium text-sm text-white'>Email</Text>
        <TextInput
          accessibilityLabel='Email'
          accessibilityState={{
            disabled: true
          }}
          value={profile.email ?? ''}
          editable={false}
          autoCapitalize='none'
          keyboardType='email-address'
          className='rounded-2xl border border-black-200 bg-black-100 p-4 text-gray-100 opacity-50'
        />
      </View>
      <View className='mb-5'>
        <Text className='mb-2 font-pmedium text-sm text-white'>Tham gia</Text>
        <TextInput
          accessibilityLabel='Ngày tham gia'
          accessibilityState={{ disabled: true }}
          value={new Date(profile.registeredAt).toLocaleDateString('vi-VN')}
          editable={false}
          className='rounded-2xl border border-black-200 bg-black-100 p-4 text-gray-100 opacity-50'
        />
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
          locked: false
        },
        {
          key: 'bio' as const,
          label: 'Tiểu sử',
          max: 500,
          locked: false
        }
      ].map((field) => (
        <View key={field.key} className='mb-5'>
          <Text className='mb-2 font-pmedium text-sm text-white'>
            {field.label}
          </Text>
          <TextInput
            accessibilityLabel={field.label}
            value={form[field.key] ?? ''}
            onChangeText={(value) =>
              onChange({
                [field.key]: value
              })
            }
            editable={!saving && !field.locked}
            multiline={field.key === 'bio'}
            placeholder={
              field.key === 'bio' ? 'Giới thiệu đôi chút về bạn...' : undefined
            }
            placeholderTextColor='#74748A'
            textAlignVertical={field.key === 'bio' ? 'top' : 'center'}
            style={
              field.key === 'bio'
                ? {
                    minHeight: 112
                  }
                : undefined
            }
            maxLength={field.max}
            autoCapitalize={field.key === 'username' ? 'none' : 'sentences'}
            className={`rounded-2xl border border-black-200 bg-black-100 p-4 text-white ${field.locked ? 'opacity-50' : ''}`}
          />
        </View>
      ))}
      <Text className='mb-2 font-pmedium text-sm text-white'>Ngày sinh</Text>
      <TextInput
        accessibilityLabel='Ngày sinh'
        value={form.dateOfBirth ?? ''}
        onChangeText={(value) =>
          onChange({
            dateOfBirth: value || null
          })
        }
        editable={!saving}
        placeholder='YYYY-MM-DD'
        placeholderTextColor='#74748A'
        maxLength={10}
        keyboardType='numbers-and-punctuation'
        className='rounded-2xl border border-black-200 bg-black-100 p-4 text-white'
      />
      <Text className='mb-3 mt-5 font-pmedium text-sm text-white'>
        Giới tính
      </Text>
      <View className='mb-6 flex-row flex-wrap gap-2'>
        {genders.map((gender) => (
          <Pressable
            key={gender.value}
            accessibilityRole='radio'
            accessibilityState={{
              checked: form.gender === gender.value
            }}
            disabled={saving}
            onPress={() =>
              onChange({
                gender: gender.value
              })
            }
            className={`flex-row items-center gap-2 rounded-full border px-4 py-3 ${form.gender === gender.value ? 'border-secondary bg-secondary/10' : 'border-black-200 bg-black-100'}`}
          >
            <Ionicons name={gender.icon} size={18} color={gender.color} />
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
    </>
  )
}
